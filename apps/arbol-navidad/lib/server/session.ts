import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const sessionDuration = 7 * 24 * 60 * 60;

function signingKey() {
  const key = process.env.TREE_ACCESS_KEY;
  return key && key.trim().length >= 24 ? key : null;
}

function secureCookie(protocol: string) {
  return protocol === "https:" || process.env.VERCEL === "1";
}

function cookieName(secure: boolean) {
  return secure ? "__Host-arbol-navidad" : "arbol-navidad-dev";
}

function signSession(key: string, session: string) {
  return createHmac("sha256", key).update("arbol-navidad/session/v1:").update(session).digest();
}

export function isAccessConfigured() {
  return Boolean(signingKey());
}

export async function hasTreeSession() {
  const key = signingKey();
  if (!key) return false;

  const jar = await cookies();
  const secureToken = jar.get(cookieName(true))?.value;
  const session = process.env.VERCEL === "1" ? secureToken : secureToken ?? jar.get(cookieName(false))?.value;
  const parts = session?.match(/^(\d{1,12})\.([a-f0-9]{32})\.([a-f0-9]{64})$/);
  if (!parts) return false;

  const [, expiry, nonce, token] = parts;
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return false;

  return timingSafeEqual(signSession(key, `${expiry}.${nonce}`), Buffer.from(token, "hex"));
}

export async function signIn(password: string, protocol: string) {
  const key = signingKey();
  if (!key) return false;

  const provided = createHash("sha256").update(password).digest();
  const expected = createHash("sha256").update(key).digest();
  if (!timingSafeEqual(expected, provided)) return false;

  const expiry = Math.floor(Date.now() / 1000) + sessionDuration;
  const session = `${expiry}.${randomBytes(16).toString("hex")}`;
  const token = signSession(key, session).toString("hex");
  await writeCookie(`${session}.${token}`, protocol, sessionDuration);
  return true;
}

export async function signOut(protocol: string) {
  await writeCookie("", protocol, 0);
}

async function writeCookie(value: string, protocol: string, maxAge: number) {
  const secure = secureCookie(protocol);
  const jar = await cookies();
  jar.set(cookieName(secure), value, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: "/",
    maxAge,
  });
}
