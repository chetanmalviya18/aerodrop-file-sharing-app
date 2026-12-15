import { useEffect } from "react";

interface WakeLockSentinelLike {
  released?: boolean;
  release(): Promise<void>;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request(type: "screen"): Promise<WakeLockSentinelLike>;
  };
}

/**
 * Progressively acquires a Screen Wake Lock while `active` is true so phones
 * and laptops do not sleep and interrupt active WebRTC P2P transfers.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === "undefined") {
      return;
    }

    const nav = navigator as unknown as NavigatorWithWakeLock;
    if (!nav.wakeLock || typeof nav.wakeLock.request !== "function") {
      return;
    }

    let cancelled = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async () => {
      try {
        const next = await nav.wakeLock?.request("screen");
        if (!next) return;
        if (cancelled) {
          await next.release().catch(() => undefined);
          return;
        }
        sentinel = next;
      } catch {
        // Ignore browser/battery-saver permission errors gracefully
      }
    };

    const handleVisibilityChange = () => {
      if (
        !cancelled &&
        typeof document !== "undefined" &&
        document.visibilityState === "visible" &&
        (!sentinel || sentinel.released)
      ) {
        void acquire();
      }
    };

    void acquire();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      cancelled = true;
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (sentinel) {
        void sentinel.release().catch(() => undefined);
        sentinel = null;
      }
    };
  }, [active]);
}
