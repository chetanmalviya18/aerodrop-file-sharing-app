import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { sanitizeArchiveEntryPath, type BundleEntry } from "../domain/bundle";
import {
  MAX_FILE_SIZE_BYTES,
  sanitizeFileName,
  validateFileSize,
} from "../domain/protocol";

const READ_SLICE_BYTES = 256 * 1024; // 256 KB non-blocking file slices

const PRECOMPRESSED_EXTENSIONS = new Set([
  "zip",
  "gz",
  "bz2",
  "xz",
  "7z",
  "rar",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "heic",
  "avif",
  "mp3",
  "aac",
  "ogg",
  "opus",
  "flac",
  "m4a",
  "mp4",
  "mov",
  "mkv",
  "avi",
  "webm",
  "pdf",
  "woff2",
]);

export interface ZipPackagingProgress {
  percent: number;
  currentFile: string;
}

export interface PackageBundleOptions {
  onProgress?: (progress: ZipPackagingProgress) => void;
  signal?: AbortSignal;
  maxFileSizeBytes?: number;
}

export class PackagingCancelledError extends Error {
  constructor(message = "Packaging cancelled by user.") {
    super(message);
    this.name = "PackagingCancelledError";
  }
}

export function isPrecompressedFile(filePath: string): boolean {
  const lastDot = filePath.lastIndexOf(".");
  if (lastDot < 0) return false;
  const ext = filePath.slice(lastDot + 1).toLowerCase();
  return PRECOMPRESSED_EXTENSIONS.has(ext);
}

/**
 * Packages multiple files or a nested folder hierarchy into a single `.zip` `File`
 * entirely in the browser using streaming 256 KB slices and smart store/deflate selection.
 */
export async function packageBundleToZipFile(
  entries: BundleEntry[],
  archiveName: string,
  options: PackageBundleOptions = {},
): Promise<File> {
  if (options.signal?.aborted) {
    throw new PackagingCancelledError();
  }

  if (entries.length === 0) {
    throw new Error("Cannot package an empty selection.");
  }

  const totalBytes = entries.reduce((sum, entry) => sum + entry.file.size, 0);
  const safeArchiveName = sanitizeFileName(archiveName);
  const outputChunks: BlobPart[] = [];

  let resolveZip!: () => void;
  let rejectZip!: (err: Error) => void;
  const zipFinished = new Promise<void>((resolve, reject) => {
    resolveZip = resolve;
    rejectZip = reject;
  });

  const zip = new Zip((err, data, final) => {
    if (err) {
      rejectZip(err);
      return;
    }
    if (data.length > 0) {
      outputChunks.push(new Uint8Array(data));
    }
    if (final) {
      resolveZip();
    }
  });

  let processedBytes = 0;

  try {
    for (const entry of entries) {
      if (options.signal?.aborted) {
        zip.terminate();
        throw new PackagingCancelledError();
      }

      const entryPath = sanitizeArchiveEntryPath(entry.relativePath);
      const entryStream = isPrecompressedFile(entryPath)
        ? new ZipPassThrough(entryPath)
        : new ZipDeflate(entryPath, { level: 1 });

      zip.add(entryStream);

      const fileSize = entry.file.size;
      if (fileSize === 0) {
        entryStream.push(new Uint8Array(0), true);
        options.onProgress?.({
          percent: Math.min(
            99,
            Math.round((processedBytes * 100) / Math.max(totalBytes, 1)),
          ),
          currentFile: entryPath,
        });
        continue;
      }

      for (let offset = 0; offset < fileSize; offset += READ_SLICE_BYTES) {
        if (options.signal?.aborted) {
          zip.terminate();
          throw new PackagingCancelledError();
        }

        const end = Math.min(offset + READ_SLICE_BYTES, fileSize);
        const sliceBuffer = await entry.file.slice(offset, end).arrayBuffer();

        if (options.signal?.aborted) {
          zip.terminate();
          throw new PackagingCancelledError();
        }

        const isLast = end >= fileSize;
        entryStream.push(new Uint8Array(sliceBuffer), isLast);

        processedBytes += end - offset;
        options.onProgress?.({
          percent: Math.min(
            99,
            Math.round((processedBytes * 100) / Math.max(totalBytes, 1)),
          ),
          currentFile: entryPath,
        });
      }
    }

    zip.end();
    await zipFinished;
  } catch (err) {
    if (err instanceof PackagingCancelledError) {
      throw err;
    }
    zip.terminate();
    throw err instanceof Error ? err : new Error("Failed to package folder.");
  }

  options.onProgress?.({ percent: 100, currentFile: safeArchiveName });

  const zipFile = new File(outputChunks, safeArchiveName, {
    type: "application/zip",
  });

  const validation = validateFileSize(
    zipFile.size,
    options.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES,
  );
  if (!validation.valid) {
    throw new Error(validation.reason);
  }

  return zipFile;
}
