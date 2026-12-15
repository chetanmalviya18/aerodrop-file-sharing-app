export interface FileWriteSink {
  readonly mode: "file-system-access" | "blob-fallback";
  write(chunk: ArrayBuffer): Promise<void>;
  close(): Promise<void>;
  abort(): Promise<void>;
}

export interface FileSystemWritableLike {
  write(data: ArrayBuffer | Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort?(reason?: unknown): Promise<void>;
}

export interface FileSystemFileHandleLike {
  createWritable(): Promise<FileSystemWritableLike>;
}

export function supportsFileSystemAccess(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as unknown as { showSaveFilePicker?: unknown })
      .showSaveFilePicker === "function"
  );
}

/**
 * Opens the native Save File Picker synchronously inside a user click gesture.
 * Returns `null` if the user cancels the dialog, or `undefined` if unsupported.
 */
export async function promptSaveFileHandle(
  suggestedName: string,
): Promise<FileSystemFileHandleLike | null | undefined> {
  if (!supportsFileSystemAccess()) {
    return undefined;
  }

  const picker = (
    window as unknown as {
      showSaveFilePicker: (options?: {
        suggestedName?: string;
      }) => Promise<FileSystemFileHandleLike>;
    }
  ).showSaveFilePicker;

  try {
    return await picker({ suggestedName });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return null;
    }
    throw err;
  }
}

/**
 * Streams incoming binary chunks directly to disk via FileSystemWritableFileStream
 * using a strict serial write queue to preserve chunk order and bound JS heap usage.
 */
export function createFileSystemSink(
  writable: FileSystemWritableLike,
): FileWriteSink {
  let writeQueue: Promise<void> = Promise.resolve();
  let closed = false;

  return {
    mode: "file-system-access",
    write(chunk: ArrayBuffer): Promise<void> {
      if (closed) {
        return Promise.reject(new Error("File sink is already closed."));
      }
      writeQueue = writeQueue.then(() => writable.write(chunk));
      return writeQueue;
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      await writeQueue;
      await writable.close();
    },
    async abort(): Promise<void> {
      if (closed) return;
      closed = true;
      await writeQueue.catch(() => undefined);
      if (typeof writable.abort === "function") {
        await writable.abort().catch(() => undefined);
      }
    },
  };
}

/**
 * Fallback sink for browsers without File System Access API (e.g., Firefox/Safari).
 * Assembles received chunks into a Blob and triggers an anchor download on close.
 */
export function createBlobFallbackSink(
  fileName: string,
  mimeType: string,
  onSaveBlob?: (blob: Blob, fileName: string) => void,
): FileWriteSink {
  const parts: ArrayBuffer[] = [];
  let closed = false;

  const defaultSave = (blob: Blob, name: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = name;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  };

  return {
    mode: "blob-fallback",
    async write(chunk: ArrayBuffer): Promise<void> {
      if (closed) {
        throw new Error("File sink is already closed.");
      }
      parts.push(chunk);
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      const blob = new Blob(parts, {
        type: mimeType || "application/octet-stream",
      });
      parts.length = 0;
      (onSaveBlob ?? defaultSave)(blob, fileName);
    },
    async abort(): Promise<void> {
      closed = true;
      parts.length = 0;
    },
  };
}
