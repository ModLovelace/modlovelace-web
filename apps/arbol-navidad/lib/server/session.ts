import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { failure, storageFailure } from "./http";
import { createSession, removeSession, sessionExists } from "./session-storage";

const sessionDays = 7;
const sessionDuration = sessionDays * 24 * 60 * 60;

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
  return createHmac("sha256", key).update("arbol-navidad/session/v2:").update(session).digest();
}

function publicSessionId(nonce: string) {
  return createHash("sha256").update("arbol-navidad/session-label/v1:").update(nonce).digest("hex").slice(0, 24);
}

export function isAccessConfigured() {
  return Boolean(signingKey());
}

async function sessionNonce() {
  const key = signingKey();
  if (!key) return null;

  const jar = await cookies();
  const secureToken = jar.get(cookieName(true))?.value;
  const session = process.env.VERCEL === "1" ? secureToken : secureToken ?? jar.get(cookieName(false))?.value;
  const parts = session?.match(/^(\d{1,12})\.([a-f0-9]{32})\.([a-f0-9]{64})$/);
  if (!parts) return null;

  const [, expiry, nonce, token] = parts;
  if (Number(expiry) <= Math.floor(Date.now() / 1000)) return null;

  return timingSafeEqual(signSession(key, `${expiry}.${nonce}`), Buffer.from(token, "hex")) ? nonce : null;
}

async function activeSessionNonce() {
  const nonce = await sessionNonce();
  return nonce && await sessionExists(nonce) ? nonce : null;
}

async function hasTreeSession() {
  return Boolean(await activeSessionNonce());
}

export async function currentSessionId() {
  const nonce = await activeSessionNonce();
  return nonce ? publicSessionId(nonce) : null;
}

export async function requireTreeSession() {
  try {
    return await hasTreeSession() ? null : failure("Ingresa la clave para abrir el árbol.", 401);
  } catch (error) {
    return storageFailure(error);
  }
}

export async function signIn(password: string, protocol: string) {
  const key = signingKey();
  if (!key) return null;

  const provided = createHash("sha256").update(password).digest();
  const expected = createHash("sha256").update(key).digest();
  if (!timingSafeEqual(expected, provided)) return null;

  const expiry = Math.floor(Date.now() / 1000) + sessionDuration;
  const nonce = randomBytes(16).toString("hex");
  const session = `${expiry}.${nonce}`;
  const token = signSession(key, session).toString("hex");
  await createSession(nonce, sessionDays + 1);
  await writeCookie(`${session}.${token}`, protocol, sessionDuration);
  return publicSessionId(nonce);
}

export async function signOut(expectedSessionId: string) {
  const nonce = await sessionNonce();
  if (!nonce) return true;
  if (publicSessionId(nonce) !== expectedSessionId) return false;
  await removeSession(nonce);
  // The revoked cookie is inert. Expiring it in the response could clear a
  // newer login from another tab while this request was in flight.
  return true;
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
