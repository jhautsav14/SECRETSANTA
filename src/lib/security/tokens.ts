import crypto from "crypto";
import { cookies } from "next/headers";

const REVEAL_CODE_LENGTH = 4;

const ORG_COOKIE = "ss_org_passes";
const PART_COOKIE = "ss_part_passes";

function getAppSecret(): string {
  return process.env.APP_SECRET || "secret-santa-local-dev-hmac-secret";
}

export function generateSecureToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("hex");
}

/** Generates a 4-digit numeric code (0000-9999) */
export function generateRevealCode(): string {
  const num = crypto.randomInt(0, 10000);
  return String(num).padStart(REVEAL_CODE_LENGTH, "0");
}

export function hashSecret(value: string): string {
  return crypto
    .createHmac("sha256", getAppSecret())
    .update(value)
    .digest("hex");
}

export function normalizeFourDigitCode(code: string): string {
  return code.trim().replace(/\D/g, "");
}

export function hashRevealCode(code: string): string {
  return hashSecret(`reveal:${normalizeFourDigitCode(code)}`);
}

export function hashJoinCode(code: string): string {
  return hashSecret(`join:${normalizeFourDigitCode(code)}`);
}

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(getAppSecret()).digest();
}

export function encryptJoinCode(code: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(normalizeFourDigitCode(code), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptJoinCode(payload: string | null | undefined): string | null {
  if (!payload) return null;
  try {
    const [ivHex, tagHex, encHex] = payload.split(":");
    if (!ivHex || !tagHex || !encHex) return null;
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getAesKey(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(encHex, "hex")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}

export function hashAccessToken(token: string): string {
  return hashSecret(`participant:${token.trim()}`);
}

export function hashOrganiserToken(token: string): string {
  return hashSecret(`organiser:${token.trim()}`);
}

type PassMap = Record<string, string>;

function parsePassCookie(raw: string | undefined): PassMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as PassMap;
    }
  } catch {
    // Ignore malformed cookie data
  }
  return {};
}

const MAX_COOKIE_ENTRIES = 3;

function capPassMap(passes: PassMap): PassMap {
  const entries = Object.entries(passes).filter(([k]) => k !== "__latest");
  const trimmed = entries.slice(-MAX_COOKIE_ENTRIES);
  const next: PassMap = Object.fromEntries(trimmed);
  if (passes.__latest) {
    next.__latest = passes.__latest;
  }
  return next;
}

export async function getOrganiserTokenFromCookies(
  eventId: string
): Promise<string | null> {
  const cookieStore = await cookies();
  const passes = parsePassCookie(cookieStore.get(ORG_COOKIE)?.value);
  return passes[eventId] ?? null;
}

export async function setOrganiserTokenCookie(
  eventId: string,
  token: string
): Promise<void> {
  const cookieStore = await cookies();
  const passes = parsePassCookie(cookieStore.get(ORG_COOKIE)?.value);
  delete passes[eventId];
  passes[eventId] = token;
  const capped = capPassMap(passes);
  cookieStore.set(ORG_COOKIE, JSON.stringify(capped), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60, // 60 days
  });
}

export async function getParticipantTokenFromCookies(
  eventId?: string
): Promise<string | null> {
  const cookieStore = await cookies();
  const passes = parsePassCookie(cookieStore.get(PART_COOKIE)?.value);
  if (eventId) {
    return passes[eventId] ?? null;
  }
  return passes.__latest ?? null;
}

export async function getAllParticipantTokensFromCookies(): Promise<PassMap> {
  const cookieStore = await cookies();
  return parsePassCookie(cookieStore.get(PART_COOKIE)?.value);
}

export async function setParticipantTokenCookie(
  eventId: string,
  token: string
): Promise<void> {
  const cookieStore = await cookies();
  const passes = parsePassCookie(cookieStore.get(PART_COOKIE)?.value);
  delete passes[eventId];
  passes[eventId] = token;
  passes.__latest = token;
  const capped = capPassMap(passes);
  cookieStore.set(PART_COOKIE, JSON.stringify(capped), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
}
