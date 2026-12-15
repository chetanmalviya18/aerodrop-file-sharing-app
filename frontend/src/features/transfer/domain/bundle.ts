import {
  MAX_FILE_SIZE_BYTES,
  sanitizeFileName,
  validateFileSize,
} from "./protocol";

export interface BundleEntry {
  file: File;
  relativePath: string;
}

export type SelectedTransferPayload =
  | {
      kind: "single";
      file: File;
      displayName: string;
      totalSize: number;
      fileCount: 1;
    }
  | {
      kind: "bundle";
      entries: BundleEntry[];
      archiveName: string;
      totalSize: number;
      fileCount: number;
    };

export type SelectionValidationResult =
  | { ok: true; selection: SelectedTransferPayload }
  | { ok: false; reason: string };

export interface FileSystemEntryLike {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath?: string;
}

export interface FileSystemFileEntryLike extends FileSystemEntryLike {
  file(
    successCallback: (file: File) => void,
    errorCallback?: (err: unknown) => void,
  ): void;
}

export interface FileSystemDirectoryReaderLike {
  readEntries(
    successCallback: (entries: FileSystemEntryLike[]) => void,
    errorCallback?: (err: unknown) => void,
  ): void;
}

export interface FileSystemDirectoryEntryLike extends FileSystemEntryLike {
  createReader(): FileSystemDirectoryReaderLike;
}

export interface DroppedEntriesResult {
  entries: BundleEntry[];
  hasDirectory: boolean;
  rootFolderName: string | null;
}

/**
 * Sanitizes a relative archive path across POSIX and Windows separators,
 * removing traversal segments (`..`), leading slashes, and control characters.
 */
export function sanitizeArchiveEntryPath(rawPath: string): string {
  if (typeof rawPath !== "string") return "file";

  let withoutControl = "";
  for (let i = 0; i < rawPath.length; i++) {
    const code = rawPath.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      withoutControl += rawPath[i];
    }
  }

  const cleanSegments = withoutControl
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.replace(/[<>:"|?*]/g, "_").trim())
    .filter((seg) => seg.length > 0 && seg !== "." && seg !== "..");

  if (cleanSegments.length === 0) {
    return "file";
  }

  return cleanSegments.join("/");
}

function deduplicateEntries(entries: BundleEntry[]): BundleEntry[] {
  const used = new Set<string>();

  return entries.map((entry) => {
    const basePath = sanitizeArchiveEntryPath(entry.relativePath);
    if (!used.has(basePath)) {
      used.add(basePath);
      return { file: entry.file, relativePath: basePath };
    }

    const slashIdx = basePath.lastIndexOf("/");
    const dir = slashIdx >= 0 ? basePath.slice(0, slashIdx + 1) : "";
    const fileName = slashIdx >= 0 ? basePath.slice(slashIdx + 1) : basePath;
    const dotIdx = fileName.lastIndexOf(".");
    const stem = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
    const ext = dotIdx > 0 ? fileName.slice(dotIdx) : "";

    let counter = 1;
    let candidate = `${dir}${stem} (${counter})${ext}`;
    while (used.has(candidate)) {
      counter++;
      candidate = `${dir}${stem} (${counter})${ext}`;
    }

    used.add(candidate);
    return { file: entry.file, relativePath: candidate };
  });
}

function deriveArchiveName(
  entries: BundleEntry[],
  archiveNameHint?: string | null,
): string {
  const formatZipName = (raw: string) => {
    const clean = sanitizeFileName(raw).replace(/\.zip$/i, "");
    return `${clean || "aerodrop-bundle"}.zip`;
  };

  if (archiveNameHint && archiveNameHint.trim().length > 0) {
    return formatZipName(archiveNameHint);
  }

  const rootSegments = new Set<string>();
  let allHaveSubdir = entries.length > 0;
  for (const entry of entries) {
    const slashIdx = entry.relativePath.indexOf("/");
    if (slashIdx <= 0) {
      allHaveSubdir = false;
      break;
    }
    rootSegments.add(entry.relativePath.slice(0, slashIdx));
  }

  if (allHaveSubdir && rootSegments.size === 1) {
    const [onlyRoot] = Array.from(rootSegments);
    return formatZipName(onlyRoot);
  }

  return "aerodrop-bundle.zip";
}

export function buildSelectionFromEntries(
  entries: BundleEntry[],
  options: {
    forceBundle?: boolean;
    archiveNameHint?: string | null;
    maxFileSizeBytes?: number;
  } = {},
): SelectionValidationResult {
  if (entries.length === 0) {
    return {
      ok: false,
      reason: "Selected folder or drop contains no files.",
    };
  }

  const totalSize = entries.reduce((sum, entry) => sum + entry.file.size, 0);
  const sizeCheck = validateFileSize(
    totalSize,
    options.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES,
  );
  if (!sizeCheck.valid) {
    return { ok: false, reason: sizeCheck.reason };
  }

  const isSingleStandalone =
    !options.forceBundle &&
    entries.length === 1 &&
    !entries[0].relativePath.includes("/");

  if (isSingleStandalone) {
    const file = entries[0].file;
    return {
      ok: true,
      selection: {
        kind: "single",
        file,
        displayName: sanitizeFileName(file.name),
        totalSize,
        fileCount: 1,
      },
    };
  }

  const normalized = deduplicateEntries(entries);
  const archiveName = deriveArchiveName(normalized, options.archiveNameHint);

  return {
    ok: true,
    selection: {
      kind: "bundle",
      entries: normalized,
      archiveName,
      totalSize,
      fileCount: normalized.length,
    },
  };
}

export function buildSelectionFromFiles(
  files: File[],
  fromFolderInput = false,
  maxFileSizeBytes: number = MAX_FILE_SIZE_BYTES,
): SelectionValidationResult {
  const entries: BundleEntry[] = files.map((file) => {
    const rel =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    return {
      file,
      relativePath: fromFolderInput ? rel : rel || file.name,
    };
  });

  return buildSelectionFromEntries(entries, {
    forceBundle: fromFolderInput,
    maxFileSizeBytes,
  });
}

function readFileEntry(entry: FileSystemFileEntryLike): Promise<File> {
  return new Promise((resolve, reject) => {
    entry.file(resolve, reject);
  });
}

function readAllDirectoryEntries(
  dirEntry: FileSystemDirectoryEntryLike,
): Promise<FileSystemEntryLike[]> {
  const reader = dirEntry.createReader();
  const collected: FileSystemEntryLike[] = [];

  const readBatch = (): Promise<FileSystemEntryLike[]> =>
    new Promise((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });

  return (async () => {
    while (true) {
      const batch = await readBatch();
      if (batch.length === 0) break;
      collected.push(...batch);
    }
    return collected;
  })();
}

async function traverseEntry(
  entry: FileSystemEntryLike,
  parentPath: string,
  out: BundleEntry[],
): Promise<void> {
  const currentPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;

  if (entry.isFile) {
    const file = await readFileEntry(entry as FileSystemFileEntryLike);
    out.push({ file, relativePath: currentPath });
    return;
  }

  if (entry.isDirectory) {
    const children = await readAllDirectoryEntries(
      entry as FileSystemDirectoryEntryLike,
    );
    for (const child of children) {
      await traverseEntry(child, currentPath, out);
    }
  }
}

export interface DataTransferLike {
  files: FileList | File[];
  items?: ArrayLike<{
    kind?: string;
    webkitGetAsEntry?: () => FileSystemEntryLike | null;
  }>;
}

/**
 * Extracts all dropped files and nested directories via `webkitGetAsEntry()`
 * with safe fallback to flat `dataTransfer.files`.
 */
export async function collectEntriesFromDataTransfer(
  dataTransfer: DataTransferLike,
): Promise<DroppedEntriesResult> {
  const items = dataTransfer.items;
  if (items && items.length > 0) {
    const rootEntries: FileSystemEntryLike[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (typeof item.webkitGetAsEntry === "function") {
        const entry = item.webkitGetAsEntry();
        if (entry) rootEntries.push(entry);
      }
    }

    if (rootEntries.length > 0) {
      const collected: BundleEntry[] = [];
      let hasDirectory = false;
      for (const entry of rootEntries) {
        if (entry.isDirectory) hasDirectory = true;
        await traverseEntry(entry, "", collected);
      }
      const rootFolderName =
        rootEntries.length === 1 && rootEntries[0].isDirectory
          ? rootEntries[0].name
          : null;
      return { entries: collected, hasDirectory, rootFolderName };
    }
  }

  const fallbackFiles = Array.from(dataTransfer.files ?? []);
  return {
    entries: fallbackFiles.map((file) => ({ file, relativePath: file.name })),
    hasDirectory: false,
    rootFolderName: null,
  };
}
