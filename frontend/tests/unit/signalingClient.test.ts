import { describe, it, expect, vi } from "vitest";
import {
  SignalingClient,
  resolveSignalingWsUrl,
  type WebSocketLike,
} from "../../src/features/transfer/infrastructure/SignalingClient";

class MockWebSocket implements WebSocketLike {
  readyState = 0; // CONNECTING
  sent: string[] = [];
  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: { code: number; reason: string }) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;

  send(data: string): void {
    this.sent.push(data);
  }

  close(code = 1000, reason = ""): void {
    this.readyState = 3; // CLOSED
    this.onclose?.({ code, reason });
  }

  triggerOpen(): void {
    this.readyState = 1; // OPEN
    this.onopen?.(new Event("open"));
  }

  triggerMessage(payload: unknown): void {
    this.onmessage?.({ data: JSON.stringify(payload) });
  }

  triggerError(): void {
    this.onerror?.(new Event("error"));
  }
}

describe("resolveSignalingWsUrl", () => {
  it("prefers explicit WS URL when provided", () => {
    expect(
      resolveSignalingWsUrl(
        "wss://signal.aerodrop.app/ws",
        "http://localhost:2000/api",
      ),
    ).toBe("wss://signal.aerodrop.app/ws");
  });

  it("derives ws:// and wss:// from HTTP API_BASE_URL", () => {
    expect(resolveSignalingWsUrl(undefined, "http://localhost:2000/api")).toBe(
      "ws://localhost:2000/ws",
    );
    expect(
      resolveSignalingWsUrl("", "https://api.aerodrop.example/api"),
    ).toBe("wss://api.aerodrop.example/ws");
  });

  it("falls back to origin when API_BASE_URL is relative", () => {
    expect(
      resolveSignalingWsUrl(undefined, "/api", "https://aerodrop.example"),
    ).toBe("wss://aerodrop.example/ws");
  });
});

describe("SignalingClient", () => {
  it("connects, sends typed signaling messages, and cleans up listeners", async () => {
    const mockWs = new MockWebSocket();
    const client = new SignalingClient({
      wsUrl: "ws://localhost:2000/ws",
      socketFactory: () => mockWs,
    });

    const onCreated = vi.fn();
    const unsubCreated = client.on("room-created", onCreated);

    const connectPromise = client.connect();
    mockWs.triggerOpen();
    await connectPromise;

    expect(client.isConnected).toBe(true);

    client.createRoom();
    client.joinRoom("  ABC234 ");
    client.sendOffer("room-1", { type: "offer", sdp: "sdp-offer" });
    client.sendAnswer("room-1", { type: "answer", sdp: "sdp-answer" });
    client.sendIceCandidate("room-1", { candidate: "cand-1" });
    client.leaveRoom("room-1");

    expect(mockWs.sent.map((s) => JSON.parse(s))).toEqual([
      { type: "create-room" },
      { type: "join-room", identifier: "ABC234" },
      { type: "offer", roomId: "room-1", sdp: { type: "offer", sdp: "sdp-offer" } },
      { type: "answer", roomId: "room-1", sdp: { type: "answer", sdp: "sdp-answer" } },
      { type: "ice-candidate", roomId: "room-1", candidate: { candidate: "cand-1" } },
      { type: "leave-room", roomId: "room-1" },
    ]);

    mockWs.triggerMessage({
      type: "room-created",
      roomId: "room-1",
      code: "ABC234",
      expiresAt: 12345,
    });
    expect(onCreated).toHaveBeenCalledWith({
      roomId: "room-1",
      code: "ABC234",
      expiresAt: 12345,
    });

    // Unsubscribe stops further invocations
    unsubCreated();
    mockWs.triggerMessage({
      type: "room-created",
      roomId: "room-2",
      code: "XYZ789",
      expiresAt: 99999,
    });
    expect(onCreated).toHaveBeenCalledTimes(1);

    client.dispose();
    expect(client.isConnected).toBe(false);
  });

  it("rejects connect() if socket errors before opening and throws when sending disconnected", async () => {
    const mockWs = new MockWebSocket();
    const client = new SignalingClient({
      wsUrl: "ws://localhost:2000/ws",
      socketFactory: () => mockWs,
    });

    expect(() => client.createRoom()).toThrow("Signaling connection is not open.");

    const onSocketError = vi.fn();
    client.on("socket-error", onSocketError);

    const connectPromise = client.connect();
    mockWs.triggerError();

    await expect(connectPromise).rejects.toThrow(
      "Failed to connect to signaling server.",
    );
    expect(onSocketError).toHaveBeenCalledTimes(1);
  });

  it("emits server error and peer-left events cleanly", async () => {
    const mockWs = new MockWebSocket();
    const client = new SignalingClient({
      wsUrl: "ws://localhost:2000/ws",
      socketFactory: () => mockWs,
    });

    const onError = vi.fn();
    const onPeerLeft = vi.fn();
    client.on("error", onError);
    client.on("peer-left", onPeerLeft);

    const p = client.connect();
    mockWs.triggerOpen();
    await p;

    mockWs.triggerMessage({
      type: "error",
      code: "ROOM_FULL",
      message: "Room is full",
    });
    mockWs.triggerMessage({
      type: "peer-left",
      roomId: "room-1",
      role: "sender",
    });

    expect(onError).toHaveBeenCalledWith({
      code: "ROOM_FULL",
      message: "Room is full",
    });
    expect(onPeerLeft).toHaveBeenCalledWith({
      roomId: "room-1",
      role: "sender",
    });
  });
});
