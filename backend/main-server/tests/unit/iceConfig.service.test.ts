import crypto from "crypto";
import { describe, it, expect } from "vitest";
import { MAX_FILE_SIZE_BYTES } from "../../src/domain/constants";
import { IceConfigService } from "../../src/application/services/iceConfig.service";

describe("IceConfigService", () => {
  it("returns configured STUN servers and default 1 GB maxFileSizeBytes", () => {
    const service = new IceConfigService({
      stunUrls: ["stun:stun.l.google.com:19302", " "],
      turnUrls: [],
    });

    const config = service.getIceConfig();

    expect(config.maxFileSizeBytes).toBe(MAX_FILE_SIZE_BYTES);
    expect(config.iceServers).toEqual([
      { urls: ["stun:stun.l.google.com:19302"] },
    ]);
  });

  it("generates ephemeral coturn HMAC-SHA1 credentials when TURN_SECRET is provided", () => {
    const secret = "super-secret-turn-key";
    const service = new IceConfigService({
      stunUrls: ["stun:stun.l.google.com:19302"],
      turnUrls: ["turn:relay.example.com:3478", "turn:relay.example.com:3478?transport=tcp"],
      turnSecret: secret,
      turnTtlSeconds: 3600,
      nowSeconds: () => 1_700_000_000,
      sessionTagGenerator: () => "deadbeef1234",
    });

    const config = service.getIceConfig();
    const expectedUsername = "1700003600:aerodrop-deadbeef1234";
    const expectedCredential = crypto
      .createHmac("sha1", secret)
      .update(expectedUsername)
      .digest("base64");

    expect(config.iceServers).toEqual([
      { urls: ["stun:stun.l.google.com:19302"] },
      {
        urls: [
          "turn:relay.example.com:3478",
          "turn:relay.example.com:3478?transport=tcp",
        ],
        username: expectedUsername,
        credential: expectedCredential,
      },
    ]);
  });

  it("falls back to static TURN credentials when TURN_SECRET is empty", () => {
    const service = new IceConfigService({
      stunUrls: [],
      turnUrls: ["turn:static.example.com:3478"],
      turnSecret: "",
      turnUsername: "static-user",
      turnPassword: "static-password",
    });

    expect(service.getIceConfig().iceServers).toEqual([
      {
        urls: ["turn:static.example.com:3478"],
        username: "static-user",
        credential: "static-password",
      },
    ]);
  });

  it("omits TURN entry when TURN_URLS is set without credentials", () => {
    const service = new IceConfigService({
      stunUrls: ["stun:stun.l.google.com:19302"],
      turnUrls: ["turn:unconfigured.example.com:3478"],
      turnSecret: "",
      turnUsername: "",
      turnPassword: "",
    });

    expect(service.getIceConfig().iceServers).toEqual([
      { urls: ["stun:stun.l.google.com:19302"] },
    ]);
  });
});
