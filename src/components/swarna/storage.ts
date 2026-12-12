import type { GreetingTheme, ShagunPayload, SwarnaStorageData } from "./types";

export const SWARNA_STORAGE_KEY = "swarna.v1";

export function loadSwarnaState(): SwarnaStorageData {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SWARNA_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSwarnaState(partial: Partial<SwarnaStorageData>): SwarnaStorageData {
  const next = { ...loadSwarnaState(), ...partial };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SWARNA_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota or private-browsing storage errors.
    }
  }
  return next;
}

/**
 * Encodes a Shagun payload to URL-safe base64 UTF-8, matching the standalone
 * `#shagun=` format so shared links remain 100% compatible.
 */
export function encodeShagunPayload(payload: ShagunPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const VALID_THEMES: GreetingTheme[] = ["crimson", "midnight", "emerald", "ivory"];
const VALID_COINS = [101, 501, 1001] as const;

export function decodeShagunPayload(encoded: string): ShagunPayload {
  if (!/^[A-Za-z0-9_-]{1,1800}$/.test(encoded)) {
    throw new Error("Invalid greeting link encoding");
  }
  let base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  base64 += "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json);

  const coinNum = Number(parsed?.c);
  if (
    !parsed ||
    parsed.v !== 1 ||
    !VALID_THEMES.includes(parsed.t) ||
    !(VALID_COINS as readonly number[]).includes(coinNum) ||
    typeof parsed.s !== "string" ||
    typeof parsed.r !== "string" ||
    typeof parsed.b !== "string" ||
    parsed.s.length > 50 ||
    parsed.r.length > 50 ||
    parsed.b.length > 240
  ) {
    throw new Error("Invalid greeting payload");
  }

  return {
    v: 1,
    s: parsed.s,
    r: parsed.r,
    b: parsed.b,
    t: parsed.t as GreetingTheme,
    c: coinNum as 101 | 501 | 1001,
    g: parsed.g && typeof parsed.g === "object" ? parsed.g : null,
  };
}
