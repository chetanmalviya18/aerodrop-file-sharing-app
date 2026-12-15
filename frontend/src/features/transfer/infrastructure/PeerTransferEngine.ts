import {
  BUFFERED_AMOUNT_HIGH_WATER,
  BUFFERED_AMOUNT_LOW_WATER,
  CHUNK_SIZE,
  MAX_FILE_SIZE_BYTES,
  computeTotalChunks,
  parseDataChannelControlMessage,
  sanitizeFileName,
  validateFileSize,
  type DataChannelControlMessage,
  type FileMetadataPayload,
} from "../domain/protocol";
import type { FileWriteSink } from "./FileWriterAdapter";
import type { SignalingClient } from "./SignalingClient";

export type TransferStatus =
  | "idle"
  | "waiting-for-peer"
  | "connecting"
  | "awaiting-acceptance"
  | "transferring"
  | "completed"
  | "declined"
  | "cancelled"
  | "error";

export type ConnectionRouteMode = "unknown" | "direct" | "relay";

export interface TransferProgressSnapshot {
  bytesTransferred: number;
  totalBytes: number;
  chunksTransferred: number;
  totalChunks: number;
  percent: number;
  speedBytesPerSec: number;
  etaSeconds: number | null;
}

export interface PeerTransferCallbacks {
  onStatusChange?: (status: TransferStatus, detail?: string) => void;
  onRoomCreated?: (info: {
    roomId: string;
    code: string;
    expiresAt: number;
  }) => void;
  onIncomingFileMeta?: (meta: FileMetadataPayload) => void;
  onProgress?: (progress: TransferProgressSnapshot) => void;
  onConnectionModeChange?: (mode: ConnectionRouteMode) => void;
  onComplete?: () => void;
  onError?: (message: string) => void;
}

export interface DataChannelLike {
  readonly readyState: RTCDataChannelState;
  readonly bufferedAmount: number;
  bufferedAmountLowThreshold: number;
  binaryType: BinaryType;
  onopen: ((ev: Event) => void) | null;
  onclose: ((ev: Event) => void) | null;
  onerror: ((ev: Event) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onbufferedamountlow: ((ev: Event) => void) | null;
  send(data: string | ArrayBuffer): void;
  close(): void;
}

export interface PeerConnectionLike {
  readonly connectionState: RTCPeerConnectionState;
  readonly iceConnectionState: RTCIceConnectionState;
  onicecandidate: ((ev: { candidate: RTCIceCandidate | null }) => void) | null;
  ondatachannel: ((ev: { channel: DataChannelLike }) => void) | null;
  onconnectionstatechange: ((ev: Event) => void) | null;
  oniceconnectionstatechange: ((ev: Event) => void) | null;
  createDataChannel(
    label: string,
    options?: RTCDataChannelInit,
  ): DataChannelLike;
  createOffer(): Promise<RTCSessionDescriptionInit>;
  createAnswer(): Promise<RTCSessionDescriptionInit>;
  setLocalDescription(desc: RTCSessionDescriptionInit): Promise<void>;
  setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void>;
  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
  getStats(): Promise<RTCStatsReport>;
  close(): void;
}

export interface PeerTransferEngineOptions {
  signaling: SignalingClient;
  iceServersProvider: () => Promise<RTCIceServer[]>;
  peerConnectionFactory?: (config: RTCConfiguration) => PeerConnectionLike;
  now?: () => number;
  progressIntervalMs?: number;
  statsPollIntervalMs?: number;
  completionAckTimeoutMs?: number;
  callbacks?: PeerTransferCallbacks;
}

interface CandidateStatEntry {
  type?: string;
  candidateType?: string;
  nominated?: boolean;
  state?: string;
  localCandidateId?: string;
  remoteCandidateId?: string;
}

export function detectConnectionRouteFromStats(
  stats: Iterable<CandidateStatEntry>,
): ConnectionRouteMode {
  const candidates = new Map<string, CandidateStatEntry>();
  const allEntries: Array<[string, CandidateStatEntry]> = [];

  if (typeof (stats as RTCStatsReport).forEach === "function") {
    (stats as RTCStatsReport).forEach((value, key) => {
      allEntries.push([key, value as CandidateStatEntry]);
      if (
        value.type === "local-candidate" ||
        value.type === "remote-candidate"
      ) {
        candidates.set(key, value as CandidateStatEntry);
      }
    });
  } else {
    let idx = 0;
    for (const entry of stats) {
      const key = `stat-${idx++}`;
      allEntries.push([key, entry]);
    }
  }

  for (const [, entry] of allEntries) {
    if (
      entry.type === "candidate-pair" &&
      (entry.nominated === true || entry.state === "succeeded")
    ) {
      const local = entry.localCandidateId
        ? candidates.get(entry.localCandidateId)
        : undefined;
      const remote = entry.remoteCandidateId
        ? candidates.get(entry.remoteCandidateId)
        : undefined;

      if (
        local?.candidateType === "relay" ||
        remote?.candidateType === "relay"
      ) {
        return "relay";
      }
      if (local?.candidateType || remote?.candidateType) {
        return "direct";
      }
    }
  }

  return "unknown";
}

/**
 * Manages the WebRTC RTCPeerConnection, RTCDataChannel framing, backpressure-controlled
 * 64 KB chunk streaming (up to 1 GB), receiver consent, and transfer cancellation.
 */
export class PeerTransferEngine {
  private readonly signaling: SignalingClient;
  private readonly iceServersProvider: () => Promise<RTCIceServer[]>;
  private readonly peerConnectionFactory: (
    config: RTCConfiguration,
  ) => PeerConnectionLike;
  private readonly now: () => number;
  private readonly progressIntervalMs: number;
  private readonly statsPollIntervalMs: number;
  private readonly completionAckTimeoutMs: number;
  private readonly callbacks: PeerTransferCallbacks;

  private pc: PeerConnectionLike | null = null;
  private dataChannel: DataChannelLike | null = null;
  private writeSink: FileWriteSink | null = null;
  private roomId: string | null = null;
  private role: "sender" | "receiver" | null = null;
  private status: TransferStatus = "idle";
  private aborted = false;

  private senderFile: File | null = null;
  private incomingMeta: FileMetadataPayload | null = null;
  private receivedBytes = 0;
  private receivedChunks = 0;
  private receiverWriteChain: Promise<void> = Promise.resolve();

  private remoteDescriptionSet = false;
  private readonly pendingIceCandidates: RTCIceCandidateInit[] = [];
  private readonly unsubSignaling: Array<() => void> = [];
  private statsTimer: ReturnType<typeof setInterval> | null = null;
  private completionAckTimer: ReturnType<typeof setTimeout> | null = null;
  private postAckCleanupTimer: ReturnType<typeof setTimeout> | null = null;
  private bufferedLowWaiterReject: ((err: Error) => void) | null = null;
  private awaitingCompletionAck = false;
  private completionAckResolve: (() => void) | null = null;
  private completionAckReject: ((err: Error) => void) | null = null;

  private transferStartTimeMs = 0;
  private lastProgressEmitMs = 0;
  private lastEmittedPercent = -1;

  constructor(options: PeerTransferEngineOptions) {
    this.signaling = options.signaling;
    this.iceServersProvider = options.iceServersProvider;
    this.peerConnectionFactory =
      options.peerConnectionFactory ??
      ((config) =>
        new RTCPeerConnection(config) as unknown as PeerConnectionLike);
    this.now = options.now ?? (() => Date.now());
    this.progressIntervalMs = options.progressIntervalMs ?? 50;
    this.statsPollIntervalMs = options.statsPollIntervalMs ?? 2000;
    this.completionAckTimeoutMs = options.completionAckTimeoutMs ?? 15_000;
    this.callbacks = options.callbacks ?? {};
  }

  get currentStatus(): TransferStatus {
    return this.status;
  }

  get activeRoomId(): string | null {
    return this.roomId;
  }

  async startSender(file: File): Promise<void> {
    const validation = validateFileSize(file.size, MAX_FILE_SIZE_BYTES);
    if (!validation.valid) {
      this.failTransfer(validation.reason);
      return;
    }

    this.resetSessionState();
    this.role = "sender";
    this.senderFile = file;

    try {
      const iceServers = await this.iceServersProvider();
      if (this.aborted) return;

      await this.signaling.connect();
      if (this.aborted) return;

      this.bindSenderSignaling(iceServers);
      this.setStatus("waiting-for-peer", "Waiting for receiver to join...");
      this.signaling.createRoom();
    } catch (err) {
      if (this.aborted) return;
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to start transfer session.",
      );
    }
  }

  async startReceiver(identifier: string): Promise<void> {
    const trimmed = identifier.trim();
    if (!trimmed) {
      this.failTransfer("Transfer link or pairing code is required.");
      return;
    }

    this.resetSessionState();
    this.role = "receiver";

    try {
      const iceServers = await this.iceServersProvider();
      if (this.aborted) return;

      await this.signaling.connect();
      if (this.aborted) return;

      this.bindReceiverSignaling(iceServers);
      this.setStatus("connecting", "Joining transfer room...");
      this.signaling.joinRoom(trimmed);
    } catch (err) {
      if (this.aborted) return;
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to join transfer room.",
      );
    }
  }

  async acceptIncomingFile(sink: FileWriteSink): Promise<void> {
    if (
      this.role !== "receiver" ||
      this.status !== "awaiting-acceptance" ||
      !this.incomingMeta ||
      !this.dataChannel ||
      this.dataChannel.readyState !== "open"
    ) {
      throw new Error("Transfer is not ready to be accepted.");
    }

    this.writeSink = sink;
    this.receivedBytes = 0;
    this.receivedChunks = 0;
    this.receiverWriteChain = Promise.resolve();
    this.transferStartTimeMs = this.now();
    this.lastProgressEmitMs = 0;
    this.lastEmittedPercent = -1;
    this.setStatus("transferring", "Receiving file...");
    this.emitProgress(
      0,
      this.incomingMeta.fileSize,
      0,
      this.incomingMeta.totalChunks,
      true,
    );
    this.sendControl({ type: "ACCEPT" });
  }

  declineIncomingFile(): void {
    if (this.role !== "receiver") return;
    if (this.dataChannel && this.dataChannel.readyState === "open") {
      this.sendControl({ type: "DECLINE" });
    }
    this.setStatus("declined", "You declined the incoming file.");
    this.cleanupResources();
  }

  async cancel(reason = "Cancelled by user"): Promise<void> {
    if (
      this.status === "completed" ||
      this.status === "cancelled" ||
      this.status === "declined" ||
      this.status === "idle"
    ) {
      return;
    }

    this.aborted = true;
    this.bufferedLowWaiterReject?.(new Error(reason));
    this.bufferedLowWaiterReject = null;
    this.rejectCompletionAck(new Error(reason));

    if (this.dataChannel && this.dataChannel.readyState === "open") {
      this.sendControl({ type: "CANCEL", reason });
    }

    if (this.writeSink) {
      await this.writeSink.abort();
      this.writeSink = null;
    }

    this.setStatus("cancelled", reason);
    this.cleanupResources();
  }

  dispose(): void {
    this.aborted = true;
    this.bufferedLowWaiterReject?.(new Error("Engine disposed"));
    this.bufferedLowWaiterReject = null;
    this.rejectCompletionAck(new Error("Engine disposed"));
    void this.writeSink?.abort();
    this.writeSink = null;
    this.cleanupResources();
    this.signaling.dispose();
  }

  private bindSenderSignaling(iceServers: RTCIceServer[]): void {
    this.unsubSignaling.push(
      this.signaling.on("room-created", (info) => {
        this.roomId = info.roomId;
        this.callbacks.onRoomCreated?.(info);
      }),
      this.signaling.on("peer-joined", () => {
        void this.initiateSenderOffer(iceServers);
      }),
      this.signaling.on("answer", ({ sdp }) => {
        void this.handleRemoteAnswer(sdp);
      }),
      this.signaling.on("ice-candidate", ({ candidate }) => {
        void this.handleRemoteIceCandidate(candidate);
      }),
      this.signaling.on("peer-left", () => {
        if (this.status !== "completed" && this.status !== "declined") {
          if (
            this.awaitingCompletionAck &&
            (this.dataChannel?.bufferedAmount ?? 0) === 0
          ) {
            this.resolveCompletionAck();
            return;
          }
          this.aborted = true;
          this.bufferedLowWaiterReject?.(new Error("Receiver disconnected"));
          this.rejectCompletionAck(new Error("Receiver disconnected"));
          this.failTransfer("Receiver disconnected from the session.");
        }
      }),
      this.signaling.on("error", ({ message }) => {
        this.failTransfer(message);
      }),
      this.signaling.on("close", () => {
        if (
          this.status === "waiting-for-peer" ||
          this.status === "connecting"
        ) {
          this.failTransfer("Lost connection to signaling server.");
        }
      }),
    );
  }

  private bindReceiverSignaling(iceServers: RTCIceServer[]): void {
    this.unsubSignaling.push(
      this.signaling.on("room-joined", ({ roomId }) => {
        this.roomId = roomId;
        this.setStatus("connecting", "Negotiating direct peer connection...");
      }),
      this.signaling.on("offer", ({ sdp }) => {
        void this.handleIncomingOffer(iceServers, sdp);
      }),
      this.signaling.on("ice-candidate", ({ candidate }) => {
        void this.handleRemoteIceCandidate(candidate);
      }),
      this.signaling.on("peer-left", () => {
        if (this.status !== "completed" && this.status !== "declined") {
          this.aborted = true;
          void this.writeSink?.abort();
          this.writeSink = null;
          this.failTransfer("Sender disconnected from the session.");
        }
      }),
      this.signaling.on("error", ({ message }) => {
        this.failTransfer(message);
      }),
      this.signaling.on("close", () => {
        if (this.status === "connecting") {
          this.failTransfer("Lost connection to signaling server.");
        }
      }),
    );
  }

  private createPeerConnection(iceServers: RTCIceServer[]): PeerConnectionLike {
    const pc = this.peerConnectionFactory({ iceServers });
    this.pc = pc;
    this.remoteDescriptionSet = false;
    this.pendingIceCandidates.length = 0;

    pc.onicecandidate = (event) => {
      if (event.candidate && this.roomId) {
        this.signaling.sendIceCandidate(
          this.roomId,
          typeof event.candidate.toJSON === "function"
            ? event.candidate.toJSON()
            : event.candidate,
        );
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        void this.pollConnectionRouteMode();
        this.startStatsPolling();
      } else if (
        pc.connectionState === "failed" ||
        pc.connectionState === "disconnected"
      ) {
        if (
          this.status !== "completed" &&
          this.status !== "cancelled" &&
          this.status !== "declined" &&
          this.status !== "error"
        ) {
          this.aborted = true;
          this.bufferedLowWaiterReject?.(new Error("Peer connection lost"));
          this.rejectCompletionAck(new Error("Peer connection lost"));
          void this.writeSink?.abort();
          this.writeSink = null;
          this.failTransfer("Peer-to-peer connection lost.");
        }
      }
    };

    return pc;
  }

  private async initiateSenderOffer(iceServers: RTCIceServer[]): Promise<void> {
    if (!this.roomId || !this.senderFile) return;

    try {
      this.setStatus("connecting", "Connecting directly to receiver...");
      const pc = this.createPeerConnection(iceServers);
      const dc = pc.createDataChannel("aerodrop-file", { ordered: true });
      this.attachSenderDataChannel(dc, this.senderFile);

      const offer = await pc.createOffer();
      if (this.aborted) return;
      await pc.setLocalDescription(offer);
      if (this.aborted) return;
      this.signaling.sendOffer(this.roomId, offer);
    } catch (err) {
      if (this.aborted) return;
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to create WebRTC offer.",
      );
    }
  }

  private async handleIncomingOffer(
    iceServers: RTCIceServer[],
    offer: RTCSessionDescriptionInit,
  ): Promise<void> {
    if (!this.roomId || this.aborted) return;

    try {
      const pc = this.createPeerConnection(iceServers);
      pc.ondatachannel = (event) => {
        this.attachReceiverDataChannel(event.channel);
      };

      await pc.setRemoteDescription(offer);
      if (this.aborted) return;
      this.remoteDescriptionSet = true;
      await this.flushPendingIceCandidates();
      if (this.aborted) return;

      const answer = await pc.createAnswer();
      if (this.aborted) return;
      await pc.setLocalDescription(answer);
      if (this.aborted) return;
      this.signaling.sendAnswer(this.roomId, answer);
    } catch (err) {
      if (this.aborted) return;
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to answer WebRTC offer.",
      );
    }
  }

  private async handleRemoteAnswer(
    answer: RTCSessionDescriptionInit,
  ): Promise<void> {
    if (!this.pc || this.aborted) return;
    try {
      await this.pc.setRemoteDescription(answer);
      if (this.aborted) return;
      this.remoteDescriptionSet = true;
      await this.flushPendingIceCandidates();
    } catch (err) {
      if (this.aborted) return;
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to apply peer answer.",
      );
    }
  }

  private async handleRemoteIceCandidate(
    candidate: RTCIceCandidateInit,
  ): Promise<void> {
    if (!this.pc || !this.remoteDescriptionSet) {
      this.pendingIceCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(candidate);
    } catch {
      // Ignore stale ICE candidates from closed/renegotiated sessions
    }
  }

  private async flushPendingIceCandidates(): Promise<void> {
    if (!this.pc) return;
    while (this.pendingIceCandidates.length > 0) {
      const next = this.pendingIceCandidates.shift();
      if (next) {
        try {
          await this.pc.addIceCandidate(next);
        } catch {
          // Ignore invalid late candidates
        }
      }
    }
  }

  private attachSenderDataChannel(dc: DataChannelLike, file: File): void {
    this.dataChannel = dc;
    dc.binaryType = "arraybuffer";
    dc.bufferedAmountLowThreshold = BUFFERED_AMOUNT_LOW_WATER;

    dc.onopen = () => {
      void this.pollConnectionRouteMode();
      this.startStatsPolling();

      const meta: FileMetadataPayload = {
        fileName: sanitizeFileName(file.name),
        fileSize: file.size,
        mimeType: file.type || "application/octet-stream",
        chunkSize: CHUNK_SIZE,
        totalChunks: computeTotalChunks(file.size, CHUNK_SIZE),
      };

      this.setStatus("awaiting-acceptance", "Waiting for receiver to accept...");
      this.sendControl({ type: "FILE_META", ...meta });
    };

    dc.onmessage = (event) => {
      if (typeof event.data !== "string") return;
      const msg = parseDataChannelControlMessage(event.data);
      if (!msg) return;

      if (msg.type === "ACCEPT" && this.status === "awaiting-acceptance") {
        this.setStatus("transferring", "Sending file...");
        void this.streamFileChunks(file);
      } else if (msg.type === "RECEIVED" && this.awaitingCompletionAck) {
        this.resolveCompletionAck();
      } else if (msg.type === "DECLINE") {
        this.aborted = true;
        this.setStatus("declined", "Receiver declined the file.");
        this.cleanupResources();
      } else if (msg.type === "CANCEL") {
        this.aborted = true;
        this.bufferedLowWaiterReject?.(new Error("Cancelled by receiver"));
        this.rejectCompletionAck(new Error("Cancelled by receiver"));
        this.setStatus("cancelled", msg.reason ?? "Cancelled by receiver.");
        this.cleanupResources();
      } else if (msg.type === "ERROR") {
        this.aborted = true;
        this.rejectCompletionAck(new Error(msg.message));
        this.failTransfer(msg.message);
      }
    };

    dc.onclose = () => {
      if (
        this.status !== "completed" &&
        this.status !== "cancelled" &&
        this.status !== "declined" &&
        this.status !== "error"
      ) {
        if (this.awaitingCompletionAck && dc.bufferedAmount === 0) {
          this.resolveCompletionAck();
          return;
        }
        this.aborted = true;
        this.bufferedLowWaiterReject?.(new Error("DataChannel closed"));
        this.rejectCompletionAck(new Error("DataChannel closed"));
        this.failTransfer("Transfer channel closed unexpectedly.");
      }
    };
  }

  private attachReceiverDataChannel(dc: DataChannelLike): void {
    this.dataChannel = dc;
    dc.binaryType = "arraybuffer";

    dc.onopen = () => {
      void this.pollConnectionRouteMode();
      this.startStatsPolling();
    };

    dc.onmessage = (event) => {
      if (typeof event.data === "string") {
        const msg = parseDataChannelControlMessage(event.data);
        if (!msg) return;
        this.handleReceiverControlMessage(msg);
        return;
      }

      void this.handleReceiverBinaryChunk(event.data);
    };

    dc.onclose = () => {
      if (
        this.status !== "completed" &&
        this.status !== "cancelled" &&
        this.status !== "declined" &&
        this.status !== "error"
      ) {
        this.aborted = true;
        void this.writeSink?.abort();
        this.writeSink = null;
        this.failTransfer("Transfer channel closed before completion.");
      }
    };
  }

  private handleReceiverControlMessage(msg: DataChannelControlMessage): void {
    switch (msg.type) {
      case "FILE_META": {
        const validation = validateFileSize(msg.fileSize, MAX_FILE_SIZE_BYTES);
        if (!validation.valid) {
          this.sendControl({ type: "ERROR", message: validation.reason });
          this.failTransfer(validation.reason);
          return;
        }
        const meta: FileMetadataPayload = {
          fileName: sanitizeFileName(msg.fileName),
          fileSize: msg.fileSize,
          mimeType: msg.mimeType,
          chunkSize: msg.chunkSize,
          totalChunks: msg.totalChunks,
        };
        this.incomingMeta = meta;
        this.setStatus("awaiting-acceptance", "Ready to download");
        this.callbacks.onIncomingFileMeta?.(meta);
        break;
      }

      case "CANCEL": {
        this.aborted = true;
        void this.writeSink?.abort();
        this.writeSink = null;
        this.setStatus("cancelled", msg.reason ?? "Cancelled by sender.");
        this.cleanupResources();
        break;
      }

      case "COMPLETE": {
        void this.finalizeReceiverTransfer(msg.totalChunks, msg.totalBytes);
        break;
      }

      case "ERROR": {
        this.aborted = true;
        void this.writeSink?.abort();
        this.writeSink = null;
        this.failTransfer(msg.message);
        break;
      }
    }
  }

  private async handleReceiverBinaryChunk(rawData: unknown): Promise<void> {
    if (
      this.aborted ||
      this.status !== "transferring" ||
      !this.writeSink ||
      !this.incomingMeta
    ) {
      return;
    }

    let chunkBuffer: ArrayBuffer;
    if (rawData instanceof ArrayBuffer) {
      chunkBuffer = rawData;
    } else if (ArrayBuffer.isView(rawData)) {
      chunkBuffer = rawData.buffer.slice(
        rawData.byteOffset,
        rawData.byteOffset + rawData.byteLength,
      ) as ArrayBuffer;
    } else if (typeof Blob !== "undefined" && rawData instanceof Blob) {
      chunkBuffer = await rawData.arrayBuffer();
      if (
        this.aborted ||
        this.status !== "transferring" ||
        !this.writeSink ||
        !this.incomingMeta
      ) {
        return;
      }
    } else {
      return;
    }

    if (this.receivedBytes + chunkBuffer.byteLength > this.incomingMeta.fileSize) {
      const errMsg = "Received data exceeds declared file size.";
      this.sendControl({ type: "ERROR", message: errMsg });
      await this.writeSink.abort();
      this.writeSink = null;
      this.failTransfer(errMsg);
      return;
    }

    this.receivedBytes += chunkBuffer.byteLength;
    this.receivedChunks += 1;
    this.emitProgress(
      this.receivedBytes,
      this.incomingMeta.fileSize,
      this.receivedChunks,
      this.incomingMeta.totalChunks,
    );

    const activeSink = this.writeSink;
    this.receiverWriteChain = this.receiverWriteChain.then(async () => {
      if (this.aborted) return;
      try {
        await activeSink.write(chunkBuffer);
      } catch (err) {
        if (!this.aborted) {
          this.aborted = true;
          await activeSink.abort().catch(() => undefined);
          this.writeSink = null;
          this.failTransfer(
            err instanceof Error ? err.message : "Failed to write file chunk.",
          );
        }
      }
    });
  }

  private async finalizeReceiverTransfer(
    expectedChunks: number,
    expectedBytes: number,
  ): Promise<void> {
    if (!this.writeSink || !this.incomingMeta || this.aborted) return;

    this.emitProgress(
      this.receivedBytes,
      this.incomingMeta.fileSize,
      this.receivedChunks,
      this.incomingMeta.totalChunks,
      true,
    );
    this.setStatus("transferring", "Saving file to disk...");

    await this.receiverWriteChain;
    if (!this.writeSink || !this.incomingMeta || this.aborted) return;

    try {
      await this.writeSink.close();
      this.writeSink = null;

      if (
        this.receivedBytes !== this.incomingMeta.fileSize ||
        this.receivedBytes !== expectedBytes ||
        this.receivedChunks !== expectedChunks
      ) {
        this.failTransfer(
          "Transfer incomplete: received byte count does not match declared file size.",
        );
        return;
      }

      this.emitProgress(
        this.receivedBytes,
        this.incomingMeta.fileSize,
        this.receivedChunks,
        this.incomingMeta.totalChunks,
        true,
      );
      this.sendControl({ type: "RECEIVED" });
      this.setStatus("completed", "File received successfully.");
      this.callbacks.onComplete?.();
      this.postAckCleanupTimer = setTimeout(() => {
        this.postAckCleanupTimer = null;
        this.cleanupResources();
      }, 150);
    } catch (err) {
      this.failTransfer(
        err instanceof Error ? err.message : "Failed to finalize saved file.",
      );
    }
  }

  private async streamFileChunks(file: File): Promise<void> {
    if (!this.dataChannel) return;

    const totalChunks = computeTotalChunks(file.size, CHUNK_SIZE);
    let sentChunks = 0;
    this.transferStartTimeMs = this.now();
    this.lastProgressEmitMs = 0;
    this.lastEmittedPercent = -1;
    this.emitProgress(0, file.size, 0, totalChunks, true);

    try {
      for (let offset = 0; offset < file.size; offset += CHUNK_SIZE) {
        if (this.aborted || this.dataChannel.readyState !== "open") {
          return;
        }

        if (this.dataChannel.bufferedAmount >= BUFFERED_AMOUNT_HIGH_WATER) {
          await this.waitForBufferedAmountLow(this.dataChannel);
        }

        if (this.aborted || this.dataChannel.readyState !== "open") {
          return;
        }

        const end = Math.min(offset + CHUNK_SIZE, file.size);
        const buffer = await file.slice(offset, end).arrayBuffer();

        if (this.aborted || this.dataChannel.readyState !== "open") {
          return;
        }

        this.dataChannel.send(buffer);
        sentChunks += 1;
        this.emitProgress(end, file.size, sentChunks, totalChunks);
      }

      if (this.aborted || this.dataChannel.readyState !== "open") {
        return;
      }

      this.sendControl({
        type: "COMPLETE",
        totalChunks,
        totalBytes: file.size,
      });

      this.emitProgress(file.size, file.size, totalChunks, totalChunks, true);
      this.setStatus("transferring", "Waiting for receiver to save file...");
      await this.waitForCompletionAck(this.dataChannel);
      if (this.aborted) {
        return;
      }

      this.setStatus("completed", "File sent directly to peer.");
      this.callbacks.onComplete?.();
      this.cleanupResources();
    } catch (err) {
      if (!this.aborted) {
        this.failTransfer(
          err instanceof Error ? err.message : "Error during P2P file stream.",
        );
      }
    }
  }

  private waitForBufferedAmountLow(dc: DataChannelLike): Promise<void> {
    if (dc.bufferedAmount <= BUFFERED_AMOUNT_LOW_WATER) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        dc.onbufferedamountlow = null;
        this.bufferedLowWaiterReject = null;
      };

      this.bufferedLowWaiterReject = (err: Error) => {
        cleanup();
        reject(err);
      };

      dc.onbufferedamountlow = () => {
        cleanup();
        resolve();
      };
    });
  }

  private waitForCompletionAck(dc: DataChannelLike): Promise<void> {
    if (this.aborted) {
      return Promise.reject(new Error("Transfer aborted"));
    }

    this.awaitingCompletionAck = true;

    return new Promise<void>((resolve, reject) => {
      const clearWaiters = () => {
        this.awaitingCompletionAck = false;
        this.completionAckResolve = null;
        this.completionAckReject = null;
        if (this.completionAckTimer) {
          clearTimeout(this.completionAckTimer);
          this.completionAckTimer = null;
        }
      };

      this.completionAckResolve = () => {
        clearWaiters();
        resolve();
      };

      this.completionAckReject = (err: Error) => {
        clearWaiters();
        reject(err);
      };

      this.completionAckTimer = setTimeout(() => {
        if (dc.bufferedAmount === 0) {
          this.resolveCompletionAck();
        } else {
          this.rejectCompletionAck(
            new Error("Timed out waiting for receiver to finish saving."),
          );
        }
      }, this.completionAckTimeoutMs);
    });
  }

  private resolveCompletionAck(): void {
    this.completionAckResolve?.();
  }

  private rejectCompletionAck(err: Error): void {
    this.completionAckReject?.(err);
  }

  private sendControl(message: DataChannelControlMessage): void {
    if (!this.dataChannel || this.dataChannel.readyState !== "open") {
      return;
    }
    this.dataChannel.send(JSON.stringify(message));
  }

  private emitProgress(
    bytesTransferred: number,
    totalBytes: number,
    chunksTransferred: number,
    totalChunks: number,
    force = false,
  ): void {
    const percent =
      totalBytes > 0
        ? Math.min(100, Math.round((bytesTransferred * 100) / totalBytes))
        : 0;

    const currentMs = this.now();
    if (
      !force &&
      currentMs - this.lastProgressEmitMs < this.progressIntervalMs &&
      percent - this.lastEmittedPercent < 2
    ) {
      return;
    }
    this.lastProgressEmitMs = currentMs;
    this.lastEmittedPercent = percent;

    const elapsedSec = Math.max((currentMs - this.transferStartTimeMs) / 1000, 0.001);
    const speedBytesPerSec = bytesTransferred / elapsedSec;
    const remainingBytes = Math.max(totalBytes - bytesTransferred, 0);
    const etaSeconds =
      speedBytesPerSec > 0 ? Math.ceil(remainingBytes / speedBytesPerSec) : null;

    this.callbacks.onProgress?.({
      bytesTransferred,
      totalBytes,
      chunksTransferred,
      totalChunks,
      percent,
      speedBytesPerSec,
      etaSeconds,
    });
  }

  private startStatsPolling(): void {
    if (this.statsTimer || !this.pc) return;
    this.statsTimer = setInterval(() => {
      void this.pollConnectionRouteMode();
    }, this.statsPollIntervalMs);
  }

  private async pollConnectionRouteMode(): Promise<void> {
    if (!this.pc) return;
    try {
      const stats = await this.pc.getStats();
      const mode = detectConnectionRouteFromStats(
        stats as unknown as Iterable<CandidateStatEntry>,
      );
      if (mode !== "unknown") {
        this.callbacks.onConnectionModeChange?.(mode);
      }
    } catch {
      // Ignore stats errors on closing connections
    }
  }

  private setStatus(status: TransferStatus, detail?: string): void {
    this.status = status;
    this.callbacks.onStatusChange?.(status, detail);
  }

  private failTransfer(message: string): void {
    this.setStatus("error", message);
    this.callbacks.onError?.(message);
    this.cleanupResources();
  }

  private resetSessionState(): void {
    this.cleanupResources();
    this.aborted = false;
    this.awaitingCompletionAck = false;
    this.roomId = null;
    this.senderFile = null;
    this.incomingMeta = null;
    this.receivedBytes = 0;
    this.receivedChunks = 0;
    this.receiverWriteChain = Promise.resolve();
    this.lastProgressEmitMs = 0;
    this.lastEmittedPercent = -1;
    this.remoteDescriptionSet = false;
    this.pendingIceCandidates.length = 0;
  }

  private cleanupResources(): void {
    this.awaitingCompletionAck = false;
    this.completionAckResolve = null;
    this.completionAckReject = null;
    if (this.completionAckTimer) {
      clearTimeout(this.completionAckTimer);
      this.completionAckTimer = null;
    }
    if (this.postAckCleanupTimer) {
      clearTimeout(this.postAckCleanupTimer);
      this.postAckCleanupTimer = null;
    }
    if (this.statsTimer) {
      clearInterval(this.statsTimer);
      this.statsTimer = null;
    }

    for (const unsub of this.unsubSignaling) {
      unsub();
    }
    this.unsubSignaling.length = 0;

    if (this.dataChannel) {
      this.dataChannel.onopen = null;
      this.dataChannel.onclose = null;
      this.dataChannel.onerror = null;
      this.dataChannel.onmessage = null;
      this.dataChannel.onbufferedamountlow = null;
      if (this.dataChannel.readyState !== "closed") {
        this.dataChannel.close();
      }
      this.dataChannel = null;
    }

    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.ondatachannel = null;
      this.pc.onconnectionstatechange = null;
      this.pc.oniceconnectionstatechange = null;
      this.pc.close();
      this.pc = null;
    }

    if (this.roomId) {
      this.signaling.leaveRoom(this.roomId);
    }
  }
}
