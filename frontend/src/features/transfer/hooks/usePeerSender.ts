import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIceConfig, fetchIceServers } from "../../../shared/config/api";
import { MAX_FILE_SIZE_BYTES } from "../domain/protocol";
import {
  buildSelectionFromEntries,
  buildSelectionFromFiles,
  type BundleEntry,
  type SelectedTransferPayload,
} from "../domain/bundle";
import {
  PeerTransferEngine,
  type ConnectionRouteMode,
  type TransferProgressSnapshot,
  type TransferSecurityInfo,
  type TransferStatus,
} from "../infrastructure/PeerTransferEngine";
import { SignalingClient } from "../infrastructure/SignalingClient";
import {
  PackagingCancelledError,
  packageBundleToZipFile,
  type ZipPackagingProgress,
} from "../infrastructure/ZipBundler";
import { useSessionHistory } from "./sessionHistoryContext";

export interface SenderRoomInfo {
  roomId: string;
  code: string;
  expiresAt: number;
  shareSecret: string;
}

export function usePeerSender() {
  const engineRef = useRef<PeerTransferEngine | null>(null);
  const packagingAbortRef = useRef<AbortController | null>(null);
  const recordedRef = useRef(false);
  const routeRef = useRef<ConnectionRouteMode>("unknown");
  const { addRecord } = useSessionHistory();

  const [selection, setSelection] = useState<SelectedTransferPayload | null>(
    null,
  );
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isPackaging, setIsPackaging] = useState(false);
  const [packagingProgress, setPackagingProgress] =
    useState<ZipPackagingProgress | null>(null);
  const [status, setStatus] = useState<TransferStatus>("idle");
  const [statusDetail, setStatusDetail] = useState<string>("");
  const [roomInfo, setRoomInfo] = useState<SenderRoomInfo | null>(null);
  const [progress, setProgress] = useState<TransferProgressSnapshot | null>(
    null,
  );
  const [connectionMode, setConnectionMode] =
    useState<ConnectionRouteMode>("unknown");
  const [securityInfo, setSecurityInfo] =
    useState<TransferSecurityInfo | null>(null);
  const [maxFileSizeBytes, setMaxFileSizeBytes] =
    useState<number>(MAX_FILE_SIZE_BYTES);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchIceConfig()
      .then((cfg) => {
        if (
          !cancelled &&
          typeof cfg.maxFileSizeBytes === "number" &&
          cfg.maxFileSizeBytes > 0
        ) {
          setMaxFileSizeBytes(cfg.maxFileSizeBytes);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      packagingAbortRef.current?.abort();
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const applyValidationResult = useCallback(
    (res: ReturnType<typeof buildSelectionFromEntries>) => {
      if (!res.ok) {
        setSelection(null);
        setActiveFile(null);
        setValidationError(res.reason);
        return;
      }

      setValidationError(null);
      setErrorMessage(null);
      setSelection(res.selection);
      setActiveFile(
        res.selection.kind === "single" ? res.selection.file : null,
      );
    },
    [],
  );

  const selectFiles = useCallback(
    (files: File[], fromFolderInput = false) => {
      if (files.length === 0) {
        setSelection(null);
        setActiveFile(null);
        setValidationError(null);
        return;
      }
      applyValidationResult(
        buildSelectionFromFiles(files, fromFolderInput, maxFileSizeBytes),
      );
    },
    [applyValidationResult, maxFileSizeBytes],
  );

  const selectDroppedEntries = useCallback(
    (
      entries: BundleEntry[],
      options: { forceBundle?: boolean; archiveNameHint?: string | null } = {},
    ) => {
      applyValidationResult(
        buildSelectionFromEntries(entries, { ...options, maxFileSizeBytes }),
      );
    },
    [applyValidationResult, maxFileSizeBytes],
  );

  const clearSelection = useCallback(() => {
    setSelection(null);
    setActiveFile(null);
    setValidationError(null);
  }, []);

  const startSharing = useCallback(async () => {
    if (!selection) return;

    packagingAbortRef.current?.abort();
    engineRef.current?.dispose();
    recordedRef.current = false;
    routeRef.current = "unknown";
    setErrorMessage(null);
    setValidationError(null);
    setProgress(null);
    setRoomInfo(null);
    setConnectionMode("unknown");
    setSecurityInfo(null);

    let fileToSend: File;
    if (selection.kind === "single") {
      fileToSend = selection.file;
    } else {
      const controller = new AbortController();
      packagingAbortRef.current = controller;
      setIsPackaging(true);
      setPackagingProgress({
        percent: 0,
        currentFile: selection.archiveName,
      });

      try {
        fileToSend = await packageBundleToZipFile(
          selection.entries,
          selection.archiveName,
          {
            signal: controller.signal,
            maxFileSizeBytes,
            onProgress: (snap) => setPackagingProgress(snap),
          },
        );
      } catch (err) {
        setIsPackaging(false);
        setPackagingProgress(null);
        packagingAbortRef.current = null;

        if (err instanceof PackagingCancelledError) {
          setStatus("idle");
          return;
        }

        const msg =
          err instanceof Error ? err.message : "Failed to package folder.";
        setValidationError(msg);
        return;
      }

      setIsPackaging(false);
      setPackagingProgress(null);
      packagingAbortRef.current = null;
    }

    setActiveFile(fileToSend);

    const engine = new PeerTransferEngine({
      signaling: new SignalingClient(),
      iceServersProvider: fetchIceServers,
      maxFileSizeBytes,
      callbacks: {
        onStatusChange: (nextStatus, detail) => {
          setStatus(nextStatus);
          setStatusDetail(detail ?? "");

          if (
            !recordedRef.current &&
            (nextStatus === "completed" ||
              nextStatus === "cancelled" ||
              nextStatus === "declined" ||
              nextStatus === "error")
          ) {
            recordedRef.current = true;
            addRecord({
              direction: "sent",
              fileName: fileToSend.name,
              fileSize: fileToSend.size,
              status: nextStatus,
              routeMode: routeRef.current,
            });
          }
        },
        onRoomCreated: (info) => {
          setRoomInfo(info);
        },
        onSecurityReady: (info) => {
          setSecurityInfo(info);
        },
        onProgress: (snapshot) => {
          setProgress(snapshot);
        },
        onConnectionModeChange: (mode) => {
          routeRef.current = mode;
          setConnectionMode(mode);
        },
        onError: (msg) => {
          setErrorMessage(msg);
        },
      },
    });

    engineRef.current = engine;
    await engine.startSender(fileToSend);
  }, [addRecord, maxFileSizeBytes, selection]);

  const cancelTransfer = useCallback(async () => {
    packagingAbortRef.current?.abort();
    await engineRef.current?.cancel("Transfer cancelled by sender.");
  }, []);

  const reset = useCallback(() => {
    packagingAbortRef.current?.abort();
    packagingAbortRef.current = null;
    engineRef.current?.dispose();
    engineRef.current = null;
    recordedRef.current = false;
    routeRef.current = "unknown";
    setSelection(null);
    setActiveFile(null);
    setValidationError(null);
    setIsPackaging(false);
    setPackagingProgress(null);
    setStatus("idle");
    setStatusDetail("");
    setRoomInfo(null);
    setProgress(null);
    setConnectionMode("unknown");
    setSecurityInfo(null);
    setErrorMessage(null);
  }, []);

  return {
    selection,
    activeFile,
    validationError,
    isPackaging,
    packagingProgress,
    status,
    statusDetail,
    roomInfo,
    progress,
    connectionMode,
    securityInfo,
    maxFileSizeBytes,
    errorMessage,
    selectFiles,
    selectDroppedEntries,
    clearSelection,
    startSharing,
    cancelTransfer,
    reset,
  };
}
