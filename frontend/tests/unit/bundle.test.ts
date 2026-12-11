import { describe, it, expect } from "vitest";
import { MAX_FILE_SIZE_BYTES } from "../../src/features/transfer/domain/protocol";
import {
  buildSelectionFromEntries,
  buildSelectionFromFiles,
  collectEntriesFromDataTransfer,
  sanitizeArchiveEntryPath,
  type FileSystemDirectoryEntryLike,
  type FileSystemEntryLike,
  type FileSystemFileEntryLike,
} from "../../src/features/transfer/domain/bundle";

describe("Bundle & Folder Domain Helpers", () => {
  it("sanitizes relative archive paths against traversal and Windows separators", () => {
    expect(sanitizeArchiveEntryPath("..\\..\\Photos\\2026\\pic?.jpg")).toBe(
      "Photos/2026/pic_.jpg",
    );
    expect(sanitizeArchiveEntryPath("/root/sub/./clip.mp4")).toBe(
      "root/sub/clip.mp4",
    );
    expect(sanitizeArchiveEntryPath("../..")).toBe("file");
  });

  it("keeps a single standalone file as kind='single' without zipping", () => {
    const video = new File([new Uint8Array(1024)], "vacation.mp4", {
      type: "video/mp4",
    });

    const result = buildSelectionFromFiles([video], false);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.selection.kind).toBe("single");
      if (result.selection.kind === "single") {
        expect(result.selection.displayName).toBe("vacation.mp4");
        expect(result.selection.totalSize).toBe(1024);
      }
    }
  });

  it("bundles multi-file selection into aerodrop-bundle.zip and deduplicates collisions", () => {
    const f1 = new File([new Uint8Array(100)], "song.mp3");
    const f2 = new File([new Uint8Array(200)], "song.mp3");
    const f3 = new File([new Uint8Array(300)], "cover.png");

    const result = buildSelectionFromFiles([f1, f2, f3], false);
    expect(result.ok).toBe(true);
    if (result.ok && result.selection.kind === "bundle") {
      expect(result.selection.archiveName).toBe("aerodrop-bundle.zip");
      expect(result.selection.fileCount).toBe(3);
      expect(result.selection.totalSize).toBe(600);
      expect(result.selection.entries.map((e) => e.relativePath)).toEqual([
        "song.mp3",
        "song (1).mp3",
        "cover.png",
      ]);
    }
  });

  it("derives archive name from single root folder and enforces 1 GB limit", () => {
    const img = new File([new Uint8Array(500)], "a.jpg");
    const vid = new File([new Uint8Array(700)], "b.mp4");

    const folderRes = buildSelectionFromEntries(
      [
        { file: img, relativePath: "MyTrip/2026/a.jpg" },
        { file: vid, relativePath: "MyTrip/b.mp4" },
      ],
      { forceBundle: true },
    );

    expect(folderRes.ok).toBe(true);
    if (folderRes.ok && folderRes.selection.kind === "bundle") {
      expect(folderRes.selection.archiveName).toBe("MyTrip.zip");
      expect(folderRes.selection.totalSize).toBe(1200);
    }

    const oversized = { name: "huge.bin", size: MAX_FILE_SIZE_BYTES } as File;
    const extra = { name: "extra.txt", size: 1 } as File;
    const overRes = buildSelectionFromEntries([
      { file: oversized, relativePath: "Folder/huge.bin" },
      { file: extra, relativePath: "Folder/extra.txt" },
    ]);
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) {
      expect(overRes.reason).toContain("1 GB");
    }
  });

  it("rejects empty folders or 0-byte bundles", () => {
    expect(buildSelectionFromFiles([], true).ok).toBe(false);
    const emptyFile = new File([], "empty.txt");
    expect(buildSelectionFromFiles([emptyFile], true).ok).toBe(false);
  });

  it("recursively collects files across batched directory reads in DataTransfer", async () => {
    const makeFileEntry = (name: string, content: string): FileSystemFileEntryLike => ({
      isFile: true,
      isDirectory: false,
      name,
      file: (cb) => cb(new File([content], name)),
    });

    const subDir: FileSystemDirectoryEntryLike = {
      isFile: false,
      isDirectory: true,
      name: "Sub",
      createReader: () => {
        const batches: FileSystemEntryLike[][] = [
          [makeFileEntry("track.mp3", "audio")],
          [],
        ];
        return {
          readEntries: (cb) => cb(batches.shift() ?? []),
        };
      },
    };

    const rootDir: FileSystemDirectoryEntryLike = {
      isFile: false,
      isDirectory: true,
      name: "Album",
      createReader: () => {
        // Simulate multi-batch readEntries behavior
        const batches: FileSystemEntryLike[][] = [
          [makeFileEntry("cover.png", "img")],
          [subDir],
          [],
        ];
        return {
          readEntries: (cb) => cb(batches.shift() ?? []),
        };
      },
    };

    const result = await collectEntriesFromDataTransfer({
      files: [],
      items: [
        {
          kind: "file",
          webkitGetAsEntry: () => rootDir,
        },
      ],
    });

    expect(result.hasDirectory).toBe(true);
    expect(result.rootFolderName).toBe("Album");
    expect(result.entries.map((e) => e.relativePath)).toEqual([
      "Album/cover.png",
      "Album/Sub/track.mp3",
    ]);
  });
});
