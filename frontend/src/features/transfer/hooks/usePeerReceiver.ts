import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIceServers } from "../../../shared/config/api";
import type { FileMetadataPayload } from "../domain/protocol";
import {
  createBlobFallbackSink,
  createFileSystemSink,
  promptSaveFileHandle,
  supportsFileSystemAccess,
} from "../infrastructure/FileWriterAdapter";
import {
  PeerTransferEngine,
  type ConnectionRouteMode,
  type TransferProgressSnapshot,
  type TransferStatus,
} from "../infrastructure/PeerTransferEngine";
import { SignalingClient } from "../infrastructure/SignalingClient";

export function usePeerReceiver(roomIdentifier: string | undefined) {
  const engineRef = useRef<PeerTransferEngine | null>(null);

  const [status, setStatus] = useState<TransferStatus>("connecting");
  const [statusDetail, setStatusDetail] = useState<string>(
    "Connecting to peer session...",
  );
  const [fileMeta, setFileMeta] = useState<FileMetadataPayload | null>(null);
  const [progress, setProgress] = useState<TransferProgressSnapshot | null>(
    null,
  );
  const [connectionMode, setConnectionMode] =
    useState<ConnectionRouteMode>("unknown");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [startingDownload, setStartingDownload] = useState(false);

  useEffect(() => {
    const id = roomIdentifier?.trim();
    if (!id) {
      return;
    }

    const engine = new PeerTransferEngine({
      signaling: new SignalingClient(),
      iceServersProvider: fetchIceServers,
      callbacks: {
        onStatusChange: (nextStatus, detail) => {
          setStatus(nextStatus);
          setStatusDetail(detail ?? "");
        },
        onIncomingFileMeta: (meta) => {
          setFileMeta(meta);
        },
        onProgress: (snapshot) => {
          setProgress(snapshot);
        },
        onConnectionModeChange: (mode) => {
          setConnectionMode(mode);
        },
        onError: (msg) => {
          setErrorMessage(msg);
        },
      },
    });

    engineRef.current = engine;
    void engine.startReceiver(id);

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [roomIdentifier]);

  const acceptDownload = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || !fileMeta || startingDownload) return;

    setStartingDownload(true);
    try {
      const fileHandle = await promptSaveFileHandle(fileMeta.fileName);

      // User cancelled native save dialog: remain in awaiting-acceptance
      if (fileHandle === null) {
        return;
      }

      const sink =
        fileHandle !== undefined
          ? createFileSystemSink(await fileHandle.createWritable())
          : createBlobFallbackSink(fileMeta.fileName, fileMeta.mimeType);

      await engine.acceptIncomingFile(sink);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to initialize file download.";
      setErrorMessage(msg);
      setStatus("error");
      setStatusDetail(msg);
    } finally {
      setStartingDownload(false);
    }
  }, [fileMeta, startingDownload]);

  const declineDownload = useCallback(() => {
    engineRef.current?.declineIncomingFile();
  }, []);

  const cancelTransfer = useCallback(async () => {
    await engineRef.current?.cancel("Download cancelled by receiver.");
  }, []);

  const hasDirectDiskStreaming = supportsFileSystemAccess();
  const showMemoryFallbackWarning =
    !hasDirectDiskStreaming &&
    fileMeta !== null &&
    fileMeta.fileSize > 512 * 1024 * 1024;

  return {
    status: roomIdentifier?.trim() ? status : ("error" as TransferStatus),
    statusDetail,
    fileMeta,
    progress,
    connectionMode,
    errorMessage: roomIdentifier?.trim()
      ? errorMessage
      : "Invalid transfer link or pairing code.",
    startingDownload,
    showMemoryFallbackWarning,
    acceptDownload,
    declineDownload,
    cancelTransfer,
  };
}
