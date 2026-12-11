export type PeerRole = "sender" | "receiver";

export type SignalingErrorCode =
  | "INVALID_MESSAGE"
  | "PAYLOAD_TOO_LARGE"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "UNAUTHORIZED_ROLE"
  | "PEER_UNAVAILABLE";

export type ClientSignalingMessage =
  | { type: "create-room" }
  | { type: "join-room"; identifier: string }
  | { type: "offer"; roomId: string; sdp: RTCSessionDescriptionInit }
  | { type: "answer"; roomId: string; sdp: RTCSessionDescriptionInit }
  | { type: "ice-candidate"; roomId: string; candidate: RTCIceCandidateInit }
  | { type: "leave-room"; roomId: string };

export type ServerSignalingMessage =
  | { type: "room-created"; roomId: string; code: string; expiresAt: number }
  | { type: "room-joined"; roomId: string; role: "receiver" }
  | { type: "peer-joined"; roomId: string }
  | { type: "offer"; roomId: string; sdp: RTCSessionDescriptionInit }
  | { type: "answer"; roomId: string; sdp: RTCSessionDescriptionInit }
  | { type: "ice-candidate"; roomId: string; candidate: RTCIceCandidateInit }
  | { type: "peer-left"; roomId: string; role: PeerRole }
  | { type: "error"; code: SignalingErrorCode; message: string };

export interface SignalingEventMap {
  open: undefined;
  close: { code: number; reason: string };
  "socket-error": Event | Error;
  "room-created": { roomId: string; code: string; expiresAt: number };
  "room-joined": { roomId: string; role: "receiver" };
  "peer-joined": { roomId: string };
  offer: { roomId: string; sdp: RTCSessionDescriptionInit };
  answer: { roomId: string; sdp: RTCSessionDescriptionInit };
  "ice-candidate": { roomId: string; candidate: RTCIceCandidateInit };
  "peer-left": { roomId: string; role: PeerRole };
  error: { code: SignalingErrorCode; message: string };
}

export interface WebSocketLike {
  readonly readyState: number;
  onopen: ((ev: Event) => void) | null;
  onclose: ((ev: { code: number; reason: string }) => void) | null;
  onerror: ((ev: Event) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export interface SignalingClientOptions {
  wsUrl?: string;
  socketFactory?: (url: string) => WebSocketLike;
}

const WS_READY_STATE_OPEN = 1;

/**
 * Derives the WebSocket signaling endpoint (`/ws`) from `VITE_WS_URL`,
 * `VITE_API_BASE_URL`, or a fallback HTTP origin.
 */
export function resolveSignalingWsUrl(
  explicitWsUrl?: string,
  apiBaseUrl?: string,
  fallbackOrigin?: string,
): string {
  const trimmedWs = explicitWsUrl?.trim();
  if (trimmedWs) {
    return trimmedWs;
  }

  const candidate = apiBaseUrl?.trim() || fallbackOrigin?.trim();
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
      return `${wsProtocol}//${parsed.host}/ws`;
    } catch {
      if (fallbackOrigin) {
        try {
          const originUrl = new URL(fallbackOrigin);
          const wsProtocol = originUrl.protocol === "https:" ? "wss:" : "ws:";
          return `${wsProtocol}//${originUrl.host}/ws`;
        } catch {
          // Fall through to default localhost URL
        }
      }
    }
  }

  return "ws://localhost:2000/ws";
}

function getDefaultWsUrl(): string {
  const envWs = import.meta.env?.VITE_WS_URL as string | undefined;
  const envApi = import.meta.env?.VITE_API_BASE_URL as string | undefined;
  const origin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  return resolveSignalingWsUrl(envWs, envApi, origin);
}

/**
 * Typed WebSocket signaling client for AeroDrop WebRTC room pairing and SDP/ICE relay.
 */
export class SignalingClient {
  private readonly wsUrl: string;
  private readonly socketFactory: (url: string) => WebSocketLike;
  private socket: WebSocketLike | null = null;
  private disposed = false;
  private readonly listeners = new Map<
    keyof SignalingEventMap,
    Set<(payload: never) => void>
  >();

  constructor(options: SignalingClientOptions = {}) {
    this.wsUrl = options.wsUrl ?? getDefaultWsUrl();
    this.socketFactory =
      options.socketFactory ??
      ((url: string) => new WebSocket(url) as unknown as WebSocketLike);
  }

  get url(): string {
    return this.wsUrl;
  }

  get isConnected(): boolean {
    return this.socket !== null && this.socket.readyState === WS_READY_STATE_OPEN;
  }

  on<K extends keyof SignalingEventMap>(
    event: K,
    handler: (payload: SignalingEventMap[K]) => void,
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = handler as (payload: never) => void;
    set.add(wrapped);

    return () => {
      set?.delete(wrapped);
    };
  }

  connect(): Promise<void> {
    if (this.disposed) {
      return Promise.reject(new Error("SignalingClient has been disposed."));
    }
    if (this.isConnected) {
      return Promise.resolve();
    }

    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const ws = this.socketFactory(this.wsUrl);
      this.socket = ws;

      ws.onopen = () => {
        if (this.disposed) {
          ws.close(1000, "Client disposed");
          this.socket = null;
          if (!settled) {
            settled = true;
            reject(new Error("SignalingClient has been disposed."));
          }
          return;
        }
        settled = true;
        this.emit("open", undefined);
        resolve();
      };

      ws.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        let parsed: ServerSignalingMessage;
        try {
          parsed = JSON.parse(event.data) as ServerSignalingMessage;
        } catch {
          return;
        }
        this.handleServerMessage(parsed);
      };

      ws.onerror = (event) => {
        this.emit("socket-error", event);
        if (!settled) {
          settled = true;
          reject(new Error("Failed to connect to signaling server."));
        }
      };

      ws.onclose = (event) => {
        this.socket = null;
        this.emit("close", { code: event.code, reason: event.reason });
        if (!settled) {
          settled = true;
          reject(new Error("Signaling socket closed before opening."));
        }
      };
    });
  }

  createRoom(): void {
    this.send({ type: "create-room" });
  }

  joinRoom(identifier: string): void {
    this.send({ type: "join-room", identifier: identifier.trim() });
  }

  sendOffer(roomId: string, sdp: RTCSessionDescriptionInit): void {
    this.send({ type: "offer", roomId, sdp });
  }

  sendAnswer(roomId: string, sdp: RTCSessionDescriptionInit): void {
    this.send({ type: "answer", roomId, sdp });
  }

  sendIceCandidate(roomId: string, candidate: RTCIceCandidateInit): void {
    this.send({ type: "ice-candidate", roomId, candidate });
  }

  leaveRoom(roomId: string): void {
    if (this.isConnected) {
      this.send({ type: "leave-room", roomId });
    }
  }

  disconnect(code = 1000, reason = "Client disconnect"): void {
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      this.socket.close(code, reason);
      this.socket = null;
    }
  }

  dispose(): void {
    this.disposed = true;
    this.disconnect();
    this.listeners.clear();
  }

  private send(message: ClientSignalingMessage): void {
    if (!this.socket || this.socket.readyState !== WS_READY_STATE_OPEN) {
      throw new Error("Signaling connection is not open.");
    }
    this.socket.send(JSON.stringify(message));
  }

  private handleServerMessage(msg: ServerSignalingMessage): void {
    switch (msg.type) {
      case "room-created":
        this.emit("room-created", {
          roomId: msg.roomId,
          code: msg.code,
          expiresAt: msg.expiresAt,
        });
        break;
      case "room-joined":
        this.emit("room-joined", { roomId: msg.roomId, role: msg.role });
        break;
      case "peer-joined":
        this.emit("peer-joined", { roomId: msg.roomId });
        break;
      case "offer":
        this.emit("offer", { roomId: msg.roomId, sdp: msg.sdp });
        break;
      case "answer":
        this.emit("answer", { roomId: msg.roomId, sdp: msg.sdp });
        break;
      case "ice-candidate":
        this.emit("ice-candidate", {
          roomId: msg.roomId,
          candidate: msg.candidate,
        });
        break;
      case "peer-left":
        this.emit("peer-left", { roomId: msg.roomId, role: msg.role });
        break;
      case "error":
        this.emit("error", { code: msg.code, message: msg.message });
        break;
    }
  }

  private emit<K extends keyof SignalingEventMap>(
    event: K,
    payload: SignalingEventMap[K],
  ): void {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      (handler as (p: SignalingEventMap[K]) => void)(payload);
    }
  }
}
