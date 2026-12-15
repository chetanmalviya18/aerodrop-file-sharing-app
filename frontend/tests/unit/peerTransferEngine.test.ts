import { describe, it, expect, vi } from "vitest";
import {
  BUFFERED_AMOUNT_HIGH_WATER,
  CHUNK_SIZE,
  MAX_FILE_SIZE_BYTES,
} from "../../src/features/transfer/domain/protocol";
import { CHUNK_OVERHEAD_BYTES } from "../../src/features/transfer/infrastructure/ChunkCrypto";
import {
  createBlobFallbackSink,
  createFileSystemSink,
  type FileSystemWritableLike,
} from "../../src/features/transfer/infrastructure/FileWriterAdapter";
import {
  PeerTransferEngine,
  detectConnectionRouteFromStats,
  type DataChannelLike,
  type PeerConnectionLike,
} from "../../src/features/transfer/infrastructure/PeerTransferEngine";
import {
  SignalingClient,
  type WebSocketLike,
} from "../../src/features/transfer/infrastructure/SignalingClient";

async function waitFor(
  predicate: () => boolean,
  timeoutMs = 2000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error("Timed out waiting for engine condition.");
    }
    await new Promise((r) => setTimeout(r, 5));
  }
}

class MockWs implements WebSocketLike {
  readyState = 0;
  sent: Array<Record<string, unknown>> = [];
  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: { code: number; reason: string }) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;

  send(data: string): void {
    this.sent.push(JSON.parse(data) as Record<string, unknown>);
  }
  close(): void {
    this.readyState = 3;
  }
  emitServer(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }
}

function createAutoOpenSignaling(ws: MockWs): SignalingClient {
  return new SignalingClient({
    wsUrl: "ws://localhost:2000/ws",
    socketFactory: () => {
      queueMicrotask(() => {
        ws.readyState = 1;
        ws.onopen?.(new Event("open"));
      });
      return ws;
    },
  });
}

class MockDataChannel implements DataChannelLike {
  readyState: RTCDataChannelState = "open";
  bufferedAmount = 0;
  bufferedAmountLowThreshold = 0;
  binaryType: BinaryType = "arraybuffer";
  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: Event) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  onbufferedamountlow: ((ev: Event) => void) | null = null;
  peerChannel: MockDataChannel | null = null;
  sentFrames: Array<string | ArrayBuffer> = [];

  send(data: string | ArrayBuffer): void {
    this.sentFrames.push(data);
    this.peerChannel?.onmessage?.({ data });
  }

  close(): void {
    this.readyState = "closed";
  }

  triggerLowWater(): void {
    this.bufferedAmount = 0;
    this.onbufferedamountlow?.(new Event("bufferedamountlow"));
  }
}

function createLinkedChannels(): [MockDataChannel, MockDataChannel] {
  const senderDc = new MockDataChannel();
  const receiverDc = new MockDataChannel();
  senderDc.peerChannel = receiverDc;
  receiverDc.peerChannel = senderDc;
  return [senderDc, receiverDc];
}

class MockPeerConnection implements PeerConnectionLike {
  connectionState: RTCPeerConnectionState = "new";
  iceConnectionState: RTCIceConnectionState = "new";
  onicecandidate: ((ev: { candidate: RTCIceCandidate | null }) => void) | null =
    null;
  ondatachannel: ((ev: { channel: DataChannelLike }) => void) | null = null;
  onconnectionstatechange: ((ev: Event) => void) | null = null;
  oniceconnectionstatechange: ((ev: Event) => void) | null = null;

  private readonly outgoingChannel?: MockDataChannel;

  constructor(outgoingChannel?: MockDataChannel) {
    this.outgoingChannel = outgoingChannel;
  }

  createDataChannel(): DataChannelLike {
    if (!this.outgoingChannel) {
      throw new Error("No mock channel provided");
    }
    return this.outgoingChannel;
  }

  async createOffer(): Promise<RTCSessionDescriptionInit> {
    return { type: "offer", sdp: "mock-offer" };
  }

  async createAnswer(): Promise<RTCSessionDescriptionInit> {
    return { type: "answer", sdp: "mock-answer" };
  }

  async setLocalDescription(): Promise<void> {}
  async setRemoteDescription(): Promise<void> {}
  async addIceCandidate(): Promise<void> {}
  async getStats(): Promise<RTCStatsReport> {
    return new Map() as unknown as RTCStatsReport;
  }
  close(): void {
    this.connectionState = "closed";
  }
}

describe("detectConnectionRouteFromStats", () => {
  it("identifies direct vs TURN relay candidate pairs", () => {
    const directStats = new Map<string, unknown>([
      ["lc1", { type: "local-candidate", candidateType: "srflx" }],
      ["rc1", { type: "remote-candidate", candidateType: "host" }],
      [
        "pair1",
        {
          type: "candidate-pair",
          nominated: true,
          localCandidateId: "lc1",
          remoteCandidateId: "rc1",
        },
      ],
    ]);
    expect(
      detectConnectionRouteFromStats(
        directStats as unknown as RTCStatsReport,
      ),
    ).toBe("direct");

    const relayStats = new Map<string, unknown>([
      ["lc1", { type: "local-candidate", candidateType: "relay" }],
      ["rc1", { type: "remote-candidate", candidateType: "srflx" }],
      [
        "pair1",
        {
          type: "candidate-pair",
          nominated: true,
          localCandidateId: "lc1",
          remoteCandidateId: "rc1",
        },
      ],
    ]);
    expect(
      detectConnectionRouteFromStats(relayStats as unknown as RTCStatsReport),
    ).toBe("relay");
  });
});

describe("FileWriterAdapter", () => {
  it("writes chunks serially to FileSystemWritableFileStream and aborts cleanly", async () => {
    const written: ArrayBuffer[] = [];
    const writable: FileSystemWritableLike = {
      write: vi.fn(async (data) => {
        written.push(data as ArrayBuffer);
      }),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    };

    const sink = createFileSystemSink(writable);
    const c1 = new Uint8Array([1, 2]).buffer;
    const c2 = new Uint8Array([3, 4]).buffer;

    await Promise.all([sink.write(c1), sink.write(c2)]);
    await sink.close();

    expect(written).toHaveLength(2);
    expect(writable.close).toHaveBeenCalledTimes(1);

    await sink.abort();
    expect(writable.abort).not.toHaveBeenCalled();
  });
});

describe("PeerTransferEngine", () => {
  it("rejects files larger than 2 GB before creating a signaling room", async () => {
    const ws = new MockWs();
    const signaling = new SignalingClient({
      wsUrl: "ws://localhost:2000/ws",
      socketFactory: () => ws,
    });
    const onError = vi.fn();

    const engine = new PeerTransferEngine({
      signaling,
      iceServersProvider: async () => [],
      callbacks: { onError },
    });

    const oversizedFile = {
      name: "huge.iso",
      size: MAX_FILE_SIZE_BYTES + 1,
      type: "application/octet-stream",
    } as File;

    await engine.startSender(oversizedFile);

    expect(onError).toHaveBeenCalledWith(
      "File exceeds the maximum 2 GB P2P transfer limit.",
    );
    expect(ws.sent).toHaveLength(0);
    expect(engine.currentStatus).toBe("error");
  });

  it("streams chunks end-to-end with backpressure and writes identical bytes on receiver", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    const senderSignaling = createAutoOpenSignaling(senderWs);
    const receiverSignaling = createAutoOpenSignaling(receiverWs);

    const onSenderComplete = vi.fn();
    const onReceiverComplete = vi.fn();
    let savedBlob: Blob | null = null;
    let savedName = "";

    const senderEngine = new PeerTransferEngine({
      signaling: senderSignaling,
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
      progressIntervalMs: 0,
      callbacks: { onComplete: onSenderComplete },
    });

    let receivedMetaName = "";
    const receiverEngine = new PeerTransferEngine({
      signaling: receiverSignaling,
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
      progressIntervalMs: 0,
      callbacks: {
        onIncomingFileMeta: (meta) => {
          receivedMetaName = meta.fileName;
        },
        onComplete: onReceiverComplete,
      },
    });

    // Build a 150 KB payload (spans 3 slices of 64 KB + 64 KB + 22 KB)
    const payload = new Uint8Array(CHUNK_SIZE * 2 + 22_000);
    for (let i = 0; i < payload.length; i++) {
      payload[i] = i % 251;
    }
    const blobFile = new File([payload], "../evil/demo-video.bin", {
      type: "application/octet-stream",
    });

    await senderEngine.startSender(blobFile);
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-123",
      code: "ABC234",
      expiresAt: Date.now() + 60_000,
    });

    await receiverEngine.startReceiver("ABC234");
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-123",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-123" });

    // Deliver offer -> answer over mock signaling
    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-123",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 10));

    const answerMsg = receiverWs.sent.find((m) => m.type === "answer");
    senderWs.emitServer({
      type: "answer",
      roomId: "room-123",
      sdp: answerMsg?.sdp,
    });

    // Simulate DataChannel open on both ends and wait for async ECDH + SEALED FILE_META
    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(
      () =>
        senderEngine.currentStatus === "awaiting-acceptance" &&
        receiverEngine.currentStatus === "awaiting-acceptance",
    );

    expect(receivedMetaName).toBe("demo-video.bin");
    expect(senderEngine.currentStatus).toBe("awaiting-acceptance");
    expect(receiverEngine.currentStatus).toBe("awaiting-acceptance");

    // Simulate backpressure right before accepting so sender pauses on high water
    senderDc.bufferedAmount = BUFFERED_AMOUNT_HIGH_WATER;

    const sink = createBlobFallbackSink(
      receivedMetaName,
      "application/octet-stream",
      (blob, name) => {
        savedBlob = blob;
        savedName = name;
      },
    );

    await receiverEngine.acceptIncomingFile(sink);
    await waitFor(() => senderEngine.currentStatus === "transferring");
    expect(senderEngine.currentStatus).toBe("transferring");

    // Release backpressure so remaining chunks stream to completion
    senderDc.triggerLowWater();
    await waitFor(
      () =>
        senderEngine.currentStatus === "completed" &&
        receiverEngine.currentStatus === "completed",
    );

    expect(onSenderComplete).toHaveBeenCalledTimes(1);
    expect(onReceiverComplete).toHaveBeenCalledTimes(1);
    expect(senderEngine.currentStatus).toBe("completed");
    expect(receiverEngine.currentStatus).toBe("completed");
    expect(savedName).toBe("demo-video.bin");
    expect(savedBlob).not.toBeNull();

    // Verify wire frames carried encrypted + 32B authenticated overhead, not raw 64 KB plaintext
    const binaryFrames = senderDc.sentFrames.filter(
      (f): f is ArrayBuffer => f instanceof ArrayBuffer,
    );
    expect(binaryFrames).toHaveLength(3);
    expect(binaryFrames[0].byteLength).toBe(CHUNK_SIZE + CHUNK_OVERHEAD_BYTES);

    const receivedBytes = new Uint8Array(await savedBlob!.arrayBuffer());
    expect(receivedBytes.length).toBe(payload.length);
    expect(receivedBytes[0]).toBe(payload[0]);
    expect(receivedBytes[receivedBytes.length - 1]).toBe(
      payload[payload.length - 1],
    );
  });

  it("handles mid-transfer cancellation cleanly and aborts receiver sink", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    const senderEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(senderWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
    });
    const receiverEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(receiverWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
    });

    const file = new File([new Uint8Array(1024)], "cancel-me.txt");
    await senderEngine.startSender(file);
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-cancel",
      code: "CNCL11",
      expiresAt: Date.now() + 60_000,
    });
    await receiverEngine.startReceiver("room-cancel");
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-cancel",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-cancel" });

    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-cancel",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 10));
    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(
      () =>
        senderEngine.currentStatus === "awaiting-acceptance" &&
        receiverEngine.currentStatus === "awaiting-acceptance",
    );

    await senderEngine.cancel("Stopped by sender");
    await waitFor(() => receiverEngine.currentStatus === "cancelled");
    expect(senderEngine.currentStatus).toBe("cancelled");
    expect(receiverEngine.currentStatus).toBe("cancelled");
  });

  it("emits immediate 0% progress snapshot and awaits slow async disk writes before COMPLETE", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    const receiverSnapshots: Array<{
      bytesTransferred: number;
      totalBytes: number;
      chunksTransferred: number;
      totalChunks: number;
      percent: number;
    }> = [];
    const onReceiverComplete = vi.fn();

    const senderEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(senderWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
      progressIntervalMs: 0,
    });
    const receiverEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(receiverWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
      progressIntervalMs: 0,
      callbacks: {
        onProgress: (snap) => {
          receiverSnapshots.push({
            bytesTransferred: snap.bytesTransferred,
            totalBytes: snap.totalBytes,
            chunksTransferred: snap.chunksTransferred,
            totalChunks: snap.totalChunks,
            percent: snap.percent,
          });
        },
        onComplete: onReceiverComplete,
      },
    });

    const payload = new Uint8Array(CHUNK_SIZE + 500);
    const file = new File([payload], "slow-disk.bin");

    await senderEngine.startSender(file);
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-slow",
      code: "SLOW11",
      expiresAt: Date.now() + 60_000,
    });
    await receiverEngine.startReceiver("room-slow");
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-slow",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-slow" });

    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-slow",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 10));
    const answerMsg = receiverWs.sent.find((m) => m.type === "answer");
    senderWs.emitServer({
      type: "answer",
      roomId: "room-slow",
      sdp: answerMsg?.sdp,
    });

    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(
      () =>
        senderEngine.currentStatus === "awaiting-acceptance" &&
        receiverEngine.currentStatus === "awaiting-acceptance",
    );

    const writtenChunks: number[] = [];
    const slowWritable: FileSystemWritableLike = {
      write: vi.fn(async (data) => {
        await new Promise((r) => setTimeout(r, 25));
        writtenChunks.push((data as ArrayBuffer).byteLength);
      }),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    };

    await receiverEngine.acceptIncomingFile(createFileSystemSink(slowWritable));
    await waitFor(
      () =>
        receiverEngine.currentStatus === "completed" &&
        senderEngine.currentStatus === "completed",
    );

    expect(receiverSnapshots[0]).toEqual({
      bytesTransferred: 0,
      totalBytes: payload.length,
      chunksTransferred: 0,
      totalChunks: 2,
      percent: 0,
    });
    expect(receiverSnapshots[receiverSnapshots.length - 1]).toEqual({
      bytesTransferred: payload.length,
      totalBytes: payload.length,
      chunksTransferred: 2,
      totalChunks: 2,
      percent: 100,
    });
    expect(writtenChunks).toEqual([CHUNK_SIZE, 500]);
    expect(onReceiverComplete).toHaveBeenCalledTimes(1);
    expect(receiverEngine.currentStatus).toBe("completed");
  });

  it("keeps sender channel and room open after COMPLETE until receiver sends RECEIVED", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    const onSenderComplete = vi.fn();
    const onReceiverComplete = vi.fn();

    const senderEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(senderWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
      progressIntervalMs: 0,
      callbacks: { onComplete: onSenderComplete },
    });
    const receiverEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(receiverWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
      progressIntervalMs: 0,
      callbacks: { onComplete: onReceiverComplete },
    });

    const file = new File([new Uint8Array(2048)], "pending-close.bin");
    await senderEngine.startSender(file);
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-ack",
      code: "ACK123",
      expiresAt: Date.now() + 60_000,
    });
    await receiverEngine.startReceiver("ACK123");
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-ack",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-ack" });

    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-ack",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 10));
    const answerMsg = receiverWs.sent.find((m) => m.type === "answer");
    senderWs.emitServer({
      type: "answer",
      roomId: "room-ack",
      sdp: answerMsg?.sdp,
    });

    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(
      () =>
        senderEngine.currentStatus === "awaiting-acceptance" &&
        receiverEngine.currentStatus === "awaiting-acceptance",
    );

    let resolveClose!: () => void;
    const closePromise = new Promise<void>((resolve) => {
      resolveClose = resolve;
    });

    const slowCloseWritable: FileSystemWritableLike = {
      write: vi.fn(async () => {}),
      close: vi.fn(() => closePromise),
      abort: vi.fn(async () => {}),
    };

    await receiverEngine.acceptIncomingFile(
      createFileSystemSink(slowCloseWritable),
    );
    await waitFor(() => vi.mocked(slowCloseWritable.close).mock.calls.length === 1);

    // Before receiver finishes saving to disk, sender MUST keep channel & signaling room open
    expect(senderEngine.currentStatus).toBe("transferring");
    expect(senderDc.readyState).toBe("open");
    expect(senderWs.sent.some((m) => m.type === "leave-room")).toBe(false);
    expect(onSenderComplete).not.toHaveBeenCalled();

    // Finish disk close on receiver -> triggers RECEIVED ACK -> sender completes & leaves
    resolveClose();
    await waitFor(
      () =>
        receiverEngine.currentStatus === "completed" &&
        senderEngine.currentStatus === "completed",
    );

    expect(onReceiverComplete).toHaveBeenCalledTimes(1);
    expect(onSenderComplete).toHaveBeenCalledTimes(1);
    expect(receiverEngine.currentStatus).toBe("completed");
    expect(senderEngine.currentStatus).toBe("completed");
    expect(senderWs.sent.some((m) => m.type === "leave-room")).toBe(true);
  });

  it("aborts disk write immediately when an attacker tampers with an in-flight chunk", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    let tampered = false;
    const origSend = senderDc.send.bind(senderDc);
    senderDc.send = (data: string | ArrayBuffer) => {
      if (data instanceof ArrayBuffer && !tampered) {
        tampered = true;
        const copy = data.slice(0);
        new Uint8Array(copy)[20] ^= 0x80; // flip 1 bit inside ciphertext
        origSend(copy);
        return;
      }
      origSend(data);
    };

    const receiverErrors: string[] = [];
    const senderEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(senderWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
    });
    const receiverEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(receiverWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
      callbacks: {
        onError: (msg) => receiverErrors.push(msg),
      },
    });

    const file = new File([new Uint8Array(4096)], "secret.pdf");
    await senderEngine.startSender(file);
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-tamper",
      code: "TMPR99",
      expiresAt: Date.now() + 60_000,
    });
    await receiverEngine.startReceiver("TMPR99");
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-tamper",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-tamper" });

    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-tamper",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 15));
    const answerMsg = receiverWs.sent.find((m) => m.type === "answer");
    senderWs.emitServer({
      type: "answer",
      roomId: "room-tamper",
      sdp: answerMsg?.sdp,
    });

    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(
      () =>
        senderEngine.currentStatus === "awaiting-acceptance" &&
        receiverEngine.currentStatus === "awaiting-acceptance",
    );

    const writable: FileSystemWritableLike = {
      write: vi.fn(async () => {}),
      close: vi.fn(async () => {}),
      abort: vi.fn(async () => {}),
    };

    await receiverEngine.acceptIncomingFile(createFileSystemSink(writable));
    await waitFor(() => receiverEngine.currentStatus === "error");

    expect(tampered).toBe(true);
    expect(writable.write).not.toHaveBeenCalled();
    expect(writable.abort).toHaveBeenCalledTimes(1);
    expect(writable.close).not.toHaveBeenCalled();
    expect(receiverEngine.currentStatus).toBe("error");
    expect(receiverErrors[0]).toMatch(/tampered|integrity verification failed/i);
  });

  it("supports #k URL-fragment share secret and blocks mismatched #k MITM attempts", async () => {
    const senderWs = new MockWs();
    const receiverWs = new MockWs();
    const [senderDc, receiverDc] = createLinkedChannels();
    const senderPc = new MockPeerConnection(senderDc);
    const receiverPc = new MockPeerConnection();

    let createdSecret = "";
    const senderSecCodes: string[] = [];
    const receiverSecCodes: string[] = [];
    const receiverErrors: string[] = [];

    const senderEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(senderWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => senderPc,
      callbacks: {
        onRoomCreated: (info) => {
          createdSecret = info.shareSecret;
        },
        onSecurityReady: (sec) => senderSecCodes.push(sec.safetyCode),
      },
    });
    const receiverEngine = new PeerTransferEngine({
      signaling: createAutoOpenSignaling(receiverWs),
      iceServersProvider: async () => [],
      peerConnectionFactory: () => receiverPc,
      callbacks: {
        onSecurityReady: (sec) => receiverSecCodes.push(sec.safetyCode),
        onError: (msg) => receiverErrors.push(msg),
      },
    });

    await senderEngine.startSender(new File([new Uint8Array(512)], "psk.bin"));
    senderWs.emitServer({
      type: "room-created",
      roomId: "room-psk",
      code: "PSK123",
      expiresAt: Date.now() + 60_000,
    });

    // Pass WRONG 32-byte secret to simulate MITM / invalid #k
    const wrongSecret = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    expect(wrongSecret).not.toBe(createdSecret);
    await receiverEngine.startReceiver("room-psk", wrongSecret);
    receiverWs.emitServer({
      type: "room-joined",
      roomId: "room-psk",
      role: "receiver",
    });
    senderWs.emitServer({ type: "peer-joined", roomId: "room-psk" });

    const offerMsg = senderWs.sent.find((m) => m.type === "offer");
    receiverWs.emitServer({
      type: "offer",
      roomId: "room-psk",
      sdp: offerMsg?.sdp,
    });
    await new Promise((r) => setTimeout(r, 15));
    const answerMsg = receiverWs.sent.find((m) => m.type === "answer");
    senderWs.emitServer({
      type: "answer",
      roomId: "room-psk",
      sdp: answerMsg?.sdp,
    });

    receiverPc.ondatachannel?.({ channel: receiverDc });
    receiverDc.onopen?.(new Event("open"));
    senderDc.onopen?.(new Event("open"));
    await waitFor(() => receiverEngine.currentStatus === "error");

    expect(senderSecCodes[0]).not.toBe(receiverSecCodes[0]);
    expect(receiverEngine.currentStatus).toBe("error");
    expect(receiverErrors[0]).toMatch(/integrity/i);
  });
});
