import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIceServers } from "../../../shared/config/api";
import { validateFileSize } from "../domain/protocol";
import {
  PeerTransferEngine,
  type ConnectionRouteMode,
  type TransferProgressSnapshot,
  type TransferStatus,
} from "../infrastructure/PeerTransferEngine";
import { SignalingClient } from "../infrastructure/SignalingClient";

export interface SenderRoomInfo {
  roomId: string;
  code: string;
  expiresAt: number;
}

export function usePeerSender() {
  const engineRef = useRef<PeerTransferEngine | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState<TransferStatus>("idle");
  const [statusDetail, setStatusDetail] = useState<string>("");
  const [roomInfo, setRoomInfo] = useState<SenderRoomInfo | null>(null);
  const [progress, setProgress] = useState<TransferProgressSnapshot | null>(
    null,
  );
  const [connectionMode, setConnectionMode] =
    useState<ConnectionRouteMode>("unknown");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const selectFile = useCallback((file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setValidationError(null);
      return;
    }

    const validation = validateFileSize(file.size);
    if (!validation.valid) {
      setSelectedFile(null);
      setValidationError(validation.reason);
      return;
    }

    setValidationError(null);
    setErrorMessage(null);
    setSelectedFile(file);
  }, []);

  const startSharing = useCallback(async () => {
    if (!selectedFile) return;

    engineRef.current?.dispose();
    setErrorMessage(null);
    setProgress(null);
    setRoomInfo(null);
    setConnectionMode("unknown");

    const engine = new PeerTransferEngine({
      signaling: new SignalingClient(),
      iceServersProvider: fetchIceServers,
      callbacks: {
        onStatusChange: (nextStatus, detail) => {
          setStatus(nextStatus);
          setStatusDetail(detail ?? "");
        },
        onRoomCreated: (info) => {
          setRoomInfo(info);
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
    await engine.startSender(selectedFile);
  }, [selectedFile]);

  const cancelTransfer = useCallback(async () => {
    await engineRef.current?.cancel("Transfer cancelled by sender.");
  }, []);

  const reset = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    setSelectedFile(null);
    setValidationError(null);
    setStatus("idle");
    setStatusDetail("");
    setRoomInfo(null);
    setProgress(null);
    setConnectionMode("unknown");
    setErrorMessage(null);
  }, []);

  return {
    selectedFile,
    validationError,
    status,
    statusDetail,
    roomInfo,
    progress,
    connectionMode,
    errorMessage,
    selectFile,
    startSharing,
    cancelTransfer,
    reset,
  };
}
