import { describe, it, expect } from "vitest";
import { RoomService } from "../../src/application/services/room.service";

describe("RoomService", () => {
  it("creates a room with a unique 6-char code and waiting state", () => {
    let time = 1000;
    const service = new RoomService({
      idleTtlMs: 5000,
      now: () => time,
      idGenerator: () => "room-uuid-1234",
      codeGenerator: () => "ABC234",
    });

    const room = service.createRoom("peer-sender");

    expect(room.id).toBe("room-uuid-1234");
    expect(room.code).toBe("ABC234");
    expect(room.state).toBe("waiting");
    expect(room.expiresAt).toBe(6000);
    expect(room.sender?.id).toBe("peer-sender");
    expect(room.receiver).toBeNull();
  });

  it("retries code generation on collision", () => {
    const codes = ["DUP111", "DUP111", "UNQ222"];
    let idx = 0;
    let uuid = 0;

    const service = new RoomService({
      idGenerator: () => `room-${++uuid}`,
      codeGenerator: () => codes[idx++],
    });

    const room1 = service.createRoom("sender-1");
    const room2 = service.createRoom("sender-2");

    expect(room1.code).toBe("DUP111");
    expect(room2.code).toBe("UNQ222");
  });

  it("allows joining by roomId or case-insensitive pairing code and enforces max 2 peers", () => {
    const service = new RoomService({
      idGenerator: () => "room-abcd-9999",
      codeGenerator: () => "XY78KP",
    });

    const room = service.createRoom("sender-1");

    const joinRes = service.joinRoom("receiver-1", "xy78kp");
    expect(joinRes.ok).toBe(true);
    if (joinRes.ok) {
      expect(joinRes.data.id).toBe(room.id);
      expect(joinRes.data.state).toBe("paired");
      expect(joinRes.data.receiver?.id).toBe("receiver-1");
    }

    const thirdPeerRes = service.joinRoom("intruder-1", room.id);
    expect(thirdPeerRes.ok).toBe(false);
    if (!thirdPeerRes.ok) {
      expect(thirdPeerRes.code).toBe("ROOM_FULL");
    }
  });

  it("prevents sender from joining their own room as receiver", () => {
    const service = new RoomService({
      idGenerator: () => "room-1",
      codeGenerator: () => "SELF99",
    });
    const room = service.createRoom("sender-1");

    const res = service.joinRoom("sender-1", room.id);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("UNAUTHORIZED_ROLE");
    }
  });

  it("routes peer partner lookup and validates expected roles", () => {
    const service = new RoomService({
      idGenerator: () => "room-1",
      codeGenerator: () => "PART22",
    });
    const room = service.createRoom("sender-1");
    service.joinRoom("receiver-1", room.id);

    const offerLookup = service.getPeerPartner(room.id, "sender-1", "sender");
    expect(offerLookup).toEqual({
      ok: true,
      data: { targetPeerId: "receiver-1", senderRole: "sender" },
    });

    const wrongRoleLookup = service.getPeerPartner(
      room.id,
      "receiver-1",
      "sender",
    );
    expect(wrongRoleLookup.ok).toBe(false);
    if (!wrongRoleLookup.ok) {
      expect(wrongRoleLookup.code).toBe("UNAUTHORIZED_ROLE");
    }
  });

  it("purges expired waiting rooms but preserves paired rooms", () => {
    let now = 10_000;
    let uuid = 0;
    const codes = ["WAIT11", "PAIR22"];
    let cIdx = 0;

    const service = new RoomService({
      idleTtlMs: 5_000,
      now: () => now,
      idGenerator: () => `room-${++uuid}`,
      codeGenerator: () => codes[cIdx++],
    });

    const waitingRoom = service.createRoom("sender-wait");
    const pairedRoom = service.createRoom("sender-pair");
    service.joinRoom("receiver-pair", pairedRoom.id);

    now = 16_000;
    const expired = service.purgeExpiredRooms();

    expect(expired.map((r) => r.id)).toEqual([waitingRoom.id]);
    expect(service.joinRoom("late-receiver", waitingRoom.id)).toEqual({
      ok: false,
      code: "ROOM_NOT_FOUND",
      message: "Transfer room not found or expired.",
    });

    const stats = service.getStats();
    expect(stats.activeRooms).toBe(1);
    expect(stats.pairedRooms).toBe(1);
    expect(stats.connectedPeers).toBe(2);
    expect(stats.rooms[0].roomIdPreview).toBe("room-2".slice(0, 8));
  });

  it("closes room when sender leaves and resets to waiting when receiver leaves", () => {
    let now = 1000;
    let uuid = 0;
    const codes = ["CODE11", "CODE22"];
    let cIdx = 0;

    const service = new RoomService({
      idleTtlMs: 5000,
      now: () => now,
      idGenerator: () => `room-${++uuid}`,
      codeGenerator: () => codes[cIdx++],
    });

    const r1 = service.createRoom("sender-1");
    service.joinRoom("receiver-1", r1.id);

    now = 3000;
    const receiverLeave = service.leavePeer("receiver-1");
    expect(receiverLeave).toEqual({
      roomId: r1.id,
      leftRole: "receiver",
      partnerId: "sender-1",
    });

    const statsAfterRecvLeave = service.getStats();
    expect(statsAfterRecvLeave.waitingRooms).toBe(1);
    expect(statsAfterRecvLeave.rooms[0].expiresAt).toBe(8000);

    service.joinRoom("receiver-2", r1.code);
    const senderLeave = service.leavePeer("sender-1");
    expect(senderLeave).toEqual({
      roomId: r1.id,
      leftRole: "sender",
      partnerId: "receiver-2",
    });
    expect(service.getStats().activeRooms).toBe(0);
  });
});
