import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { isSlotId } from "../slots";

const prefix = "arbol-navidad/v1/";
const emptyPiece = "{}";

function localDirectory() {
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) return undefined;
  return process.env.TREE_LOCAL_DATA_DIR;
}

function blobPath(id: string) {
  return `${prefix}${id}`;
}

function localRevision(metadata: { mtimeMs: number; size: number }) {
  return `${metadata.mtimeMs}-${metadata.size}`;
}

function validPiece(id: string, size: number, revision: string) {
  // Each slot stores either its WebP photo or the two-byte empty marker.
  return { id, hasPhoto: size > emptyPiece.length, revision };
}

function isMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export async function listPieces() {
  const directory = localDirectory();
  if (directory) {
    // Local data lives at a runtime-configured path outside the application bundle.
    await mkdir(/* turbopackIgnore: true */ directory, { recursive: true, mode: 0o700 });
    const entries = await readdir(/* turbopackIgnore: true */ directory, { withFileTypes: true });
    const pieces = await Promise.all(entries.filter((entry) => entry.isFile() && isSlotId(entry.name)).map(async (entry) => {
      try {
        const path = join(/* turbopackIgnore: true */ directory, entry.name);
        const metadata = await stat(/* turbopackIgnore: true */ path);
        return validPiece(entry.name, metadata.size, localRevision(metadata));
      } catch (error) {
        if (isMissing(error)) return null;
        throw error;
      }
    }));
    return pieces.filter((piece) => piece !== null);
  }

  const pieces: ReturnType<typeof validPiece>[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, limit: 100, cursor });
    for (const blob of page.blobs) {
      const id = blob.pathname.slice(prefix.length);
      if (isSlotId(id)) pieces.push(validPiece(id, blob.size, blob.etag));
    }
    cursor = page.cursor;
  } while (cursor);
  return pieces;
}

export async function savePiece(id: string, image: Buffer | null) {
  const directory = localDirectory();
  if (directory) {
    await mkdir(/* turbopackIgnore: true */ directory, { recursive: true, mode: 0o700 });
    const temporary = join(/* turbopackIgnore: true */ directory, `.${randomUUID()}.tmp`);
    const path = join(/* turbopackIgnore: true */ directory, id);
    try {
      await writeFile(/* turbopackIgnore: true */ temporary, image ?? emptyPiece, { mode: 0o600 });
      const metadata = await stat(/* turbopackIgnore: true */ temporary);
      await rename(/* turbopackIgnore: true */ temporary, /* turbopackIgnore: true */ path);
      return validPiece(id, metadata.size, localRevision(metadata));
    } finally {
      await rm(/* turbopackIgnore: true */ temporary, { force: true });
    }
  }

  const blob = await put(blobPath(id), image ?? emptyPiece, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: image ? "image/webp" : "application/json",
  });
  return validPiece(id, image?.byteLength ?? emptyPiece.length, blob.etag);
}

export async function deletePiece(id: string) {
  const directory = localDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, id);
    await rm(/* turbopackIgnore: true */ path, { force: true });
    return;
  }
  await del(blobPath(id));
}

export async function piecePhoto(id: string) {
  const directory = localDirectory();
  if (directory) {
    try {
      const path = join(/* turbopackIgnore: true */ directory, id);
      const photo = await readFile(/* turbopackIgnore: true */ path);
      if (photo.byteLength <= emptyPiece.length) return null;
      return new Blob([Uint8Array.from(photo)]).stream();
    } catch (error) {
      if (isMissing(error)) return null;
      throw error;
    }
  }

  const result = await get(blobPath(id), { access: "private", useCache: false });
  if (result?.statusCode !== 200) return null;
  if (result.blob.contentType !== "image/webp") {
    await result.stream.cancel();
    return null;
  }
  return result.stream;
}
