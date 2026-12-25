/**
 * Validates that a redirect target is a strictly relative internal path.
 * Rejects protocol-relative URLs (`//...`), backslash normalization bypasses (`/\...`),
 * and control characters to prevent open redirects.
 */
export function sanitizeRelativeRedirect(
  raw: string | null | undefined,
  fallback = "/account"
): string {
  const value = raw?.trim();
  if (!value) return fallback;
  if (/[\r\n\0\\]/.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

/**
 * Resolves the canonical public origin for server-side OAuth and email links,
 * validating forwarded host headers against strict hostname syntax.
 */
export function resolveSafeSiteOrigin(
  headerHost: string | null | undefined,
  headerProto: string | null | undefined
): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed env override and inspect request headers below
    }
  }

  const firstHost = headerHost?.split(",")[0]?.trim();
  if (firstHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(firstHost)) {
    const rawProto = headerProto?.split(",")[0]?.trim().toLowerCase();
    const proto =
      rawProto === "https" || rawProto === "http"
        ? rawProto
        : firstHost.startsWith("localhost") || firstHost.startsWith("127.0.0.1")
          ? "http"
          : "https";
    return `${proto}://${firstHost}`;
  }

  return "http://localhost:3000";
}

/**
 * Inspects leading file magic bytes to verify uploaded images match declared types.
 */
export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Validates that an asset URL is either an internal root-relative path or HTTP(S) URL.
 * Blocks `javascript:`, `data:`, and protocol-relative strings.
 */
export function isSafeAssetUrl(raw: string | null | undefined): boolean {
  const value = raw?.trim();
  if (!value) return true;
  if (/[\r\n\0\\]/.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_BUCKETS = new Map<string, RateLimitBucket>();

/**
 * Fixed-window in-memory rate limiter for abuse protection on public endpoints.
 */
export function consumeRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();

  // Opportunistic pruning keeps memory bounded across long-lived processes
  if (RATE_LIMIT_BUCKETS.size > 500) {
    for (const [entryKey, bucket] of RATE_LIMIT_BUCKETS.entries()) {
      if (bucket.resetAt <= now) {
        RATE_LIMIT_BUCKETS.delete(entryKey);
      }
    }
  }

  const existing = RATE_LIMIT_BUCKETS.get(key);
  if (!existing || existing.resetAt <= now) {
    RATE_LIMIT_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
