import crypto from "crypto";
import {
  DEFAULT_TURN_TTL_SECONDS,
  MAX_FILE_SIZE_BYTES,
} from "../../domain/constants";

export interface IceServerDTO {
  urls: string[];
  username?: string;
  credential?: string;
}

export interface IceConfigResponseDTO {
  iceServers: IceServerDTO[];
  maxFileSizeBytes: number;
}

export interface IceConfigOptions {
  stunUrls: string[];
  turnUrls: string[];
  turnSecret?: string;
  turnUsername?: string;
  turnPassword?: string;
  turnTtlSeconds?: number;
  maxFileSizeBytes?: number;
  nowSeconds?: () => number;
  sessionTagGenerator?: () => string;
}

/**
 * Generates WebRTC ICE server configuration (STUN + TURN) and time-limited
 * HMAC-SHA1 credentials compatible with coturn `--use-auth-secret`.
 */
export class IceConfigService {
  private readonly stunUrls: string[];
  private readonly turnUrls: string[];
  private readonly turnSecret: string;
  private readonly turnUsername: string;
  private readonly turnPassword: string;
  private readonly turnTtlSeconds: number;
  private readonly maxFileSizeBytes: number;
  private readonly nowSeconds: () => number;
  private readonly sessionTagGenerator: () => string;

  constructor(options: IceConfigOptions) {
    this.stunUrls = options.stunUrls.filter((u) => u.trim().length > 0);
    this.turnUrls = options.turnUrls.filter((u) => u.trim().length > 0);
    this.turnSecret = (options.turnSecret ?? "").trim();
    this.turnUsername = (options.turnUsername ?? "").trim();
    this.turnPassword = (options.turnPassword ?? "").trim();
    this.turnTtlSeconds = options.turnTtlSeconds ?? DEFAULT_TURN_TTL_SECONDS;
    this.maxFileSizeBytes = options.maxFileSizeBytes ?? MAX_FILE_SIZE_BYTES;
    this.nowSeconds = options.nowSeconds ?? (() => Math.floor(Date.now() / 1000));
    this.sessionTagGenerator =
      options.sessionTagGenerator ??
      (() => crypto.randomBytes(6).toString("hex"));
  }

  getIceConfig(): IceConfigResponseDTO {
    const iceServers: IceServerDTO[] = [];

    if (this.stunUrls.length > 0) {
      iceServers.push({ urls: [...this.stunUrls] });
    }

    if (this.turnUrls.length > 0) {
      if (this.turnSecret.length > 0) {
        const expiresAt = this.nowSeconds() + this.turnTtlSeconds;
        const username = `${expiresAt}:aerodrop-${this.sessionTagGenerator()}`;
        const credential = crypto
          .createHmac("sha1", this.turnSecret)
          .update(username)
          .digest("base64");

        iceServers.push({
          urls: [...this.turnUrls],
          username,
          credential,
        });
      } else if (this.turnUsername.length > 0 && this.turnPassword.length > 0) {
        iceServers.push({
          urls: [...this.turnUrls],
          username: this.turnUsername,
          credential: this.turnPassword,
        });
      }
    }

    return {
      iceServers,
      maxFileSizeBytes: this.maxFileSizeBytes,
    };
  }
}
