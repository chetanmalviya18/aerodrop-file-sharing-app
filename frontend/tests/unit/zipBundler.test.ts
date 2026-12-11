import { unzipSync, strFromU8 } from "fflate";
import { describe, it, expect } from "vitest";
import {
  PackagingCancelledError,
  isPrecompressedFile,
  packageBundleToZipFile,
} from "../../src/features/transfer/infrastructure/ZipBundler";

describe("ZipBundler", () => {
  it("classifies pre-compressed media/archive extensions vs text files", () => {
    expect(isPrecompressedFile("Photos/pic.JPG")).toBe(true);
    expect(isPrecompressedFile("clip.mp4")).toBe(true);
    expect(isPrecompressedFile("song.mp3")).toBe(true);
    expect(isPrecompressedFile("archive.zip")).toBe(true);
    expect(isPrecompressedFile("docs/readme.md")).toBe(false);
    expect(isPrecompressedFile("notes")).toBe(false);
  });

  it("packages nested folder entries into a valid ZIP preserving structure and exact bytes", async () => {
    const imgBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const textContent = "Hello AeroDrop Folder Sharing!\nLine 2";

    const entries = [
      {
        file: new File([imgBytes], "cover.png", { type: "image/png" }),
        relativePath: "Album/Images/cover.png",
      },
      {
        file: new File([textContent], "notes.txt", { type: "text/plain" }),
        relativePath: "Album/notes.txt",
      },
    ];

    const progressUpdates: number[] = [];
    const zipFile = await packageBundleToZipFile(entries, "Album.zip", {
      onProgress: (p) => progressUpdates.push(p.percent),
    });

    expect(zipFile.name).toBe("Album.zip");
    expect(zipFile.type).toBe("application/zip");
    expect(progressUpdates[progressUpdates.length - 1]).toBe(100);

    const zippedBytes = new Uint8Array(await zipFile.arrayBuffer());
    const extracted = unzipSync(zippedBytes);

    expect(Object.keys(extracted).sort()).toEqual([
      "Album/Images/cover.png",
      "Album/notes.txt",
    ]);
    expect(extracted["Album/Images/cover.png"]).toEqual(imgBytes);
    expect(strFromU8(extracted["Album/notes.txt"])).toBe(textContent);
  });

  it("aborts cleanly when AbortSignal is triggered", async () => {
    const controller = new AbortController();
    controller.abort();

    const file = new File([new Uint8Array(1024)], "clip.mp4");
    await expect(
      packageBundleToZipFile(
        [{ file, relativePath: "Folder/clip.mp4" }],
        "Folder.zip",
        { signal: controller.signal },
      ),
    ).rejects.toBeInstanceOf(PackagingCancelledError);
  });
});
