import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { del, get, put } from "@vercel/blob";
import { isMissing, localDirectory } from "./local-storage";

function blobPath(nonce: string) {
  return `arbol-navidad/sessions/v1/${nonce}`;
}

function sessionDirectory() {
  const directory = localDirectory();
  return directory ? join(/* turbopackIgnore: true */ directory, ".sessions") : undefined;
}

export async function createSession(nonce: string, ttlDays: number) {
  const directory = sessionDirectory();
  if (directory) {
    await mkdir(/* turbopackIgnore: true */ directory, { recursive: true, mode: 0o700 });
    const path = join(/* turbopackIgnore: true */ directory, nonce);
    await writeFile(/* turbopackIgnore: true */ path, "", { mode: 0o600, flag: "wx" });
    return;
  }
  await put(blobPath(nonce), "{}", { access: "private", contentType: "application/json", ttlDays });
}

export async function sessionExists(nonce: string) {
  const directory = sessionDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, nonce);
    try {
      return (await stat(/* turbopackIgnore: true */ path)).isFile();
    } catch (error) {
      if (isMissing(error)) return false;
      throw error;
    }
  }

  const result = await get(blobPath(nonce), { access: "private", useCache: false });
  if (result?.statusCode !== 200) return false;
  await result.stream.cancel();
  return true;
}

export async function removeSession(nonce: string) {
  const directory = sessionDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, nonce);
    await rm(/* turbopackIgnore: true */ path, { force: true });
    return;
  }
  await del(blobPath(nonce));
}
