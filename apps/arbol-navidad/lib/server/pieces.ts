import { randomUUID } from "node:crypto";
import { mkdir, open, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, BlobUnknownError, del, get, head, list, put } from "@vercel/blob";
import { isSlotId } from "../slots";
import { isMissing, localDirectory } from "./local-storage";

const prefix = "arbol-navidad/v1/";
const emptyPiece = "{}";
const localWrites = new Map<string, Promise<unknown>>();

export class PieceConflict extends Error {}

function queueLocalWrite<T>(path: string, write: () => Promise<T>): Promise<T> {
  const result = (localWrites.get(path) ?? Promise.resolve()).catch(() => {}).then(write);
  localWrites.set(path, result);
  return result.finally(() => {
    if (localWrites.get(path) === result) localWrites.delete(path);
  });
}

function blobPath(id: string) {
  return `${prefix}${id}`;
}

function localRevision(metadata: { mtimeMs: number; size: number; ino: number }) {
  return `${metadata.ino}-${metadata.mtimeMs}-${metadata.size}`;
}

function validPiece(id: string, size: number, revision: string) {
  // Each slot stores either its WebP photo or the two-byte empty marker.
  return { id, hasPhoto: size > emptyPiece.length, revision };
}

async function checkLocalRevision(path: string, revision: string) {
  let current = "new";
  try {
    current = localRevision(await stat(/* turbopackIgnore: true */ path));
  } catch (error) {
    if (!isMissing(error)) throw error;
  }
  if (current !== revision) throw new PieceConflict();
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

export async function savePiece(id: string, image: Buffer | null, revision: string) {
  const directory = localDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, id);
    return queueLocalWrite(path, async () => {
      await checkLocalRevision(path, revision);
      await mkdir(/* turbopackIgnore: true */ directory, { recursive: true, mode: 0o700 });
      const temporary = join(/* turbopackIgnore: true */ directory, `.${randomUUID()}.tmp`);
      try {
        await writeFile(/* turbopackIgnore: true */ temporary, image ?? emptyPiece, { mode: 0o600 });
        const metadata = await stat(/* turbopackIgnore: true */ temporary);
        await rename(/* turbopackIgnore: true */ temporary, /* turbopackIgnore: true */ path);
        return validPiece(id, metadata.size, localRevision(metadata));
      } finally {
        await rm(/* turbopackIgnore: true */ temporary, { force: true });
      }
    });
  }

  const path = blobPath(id);
  try {
    const blob = await put(path, image ?? emptyPiece, {
      access: "private",
      addRandomSuffix: false,
      ...(revision === "new" ? { allowOverwrite: false } : { ifMatch: revision }),
      contentType: image ? "image/webp" : "application/json",
    });
    return validPiece(id, image?.byteLength ?? emptyPiece.length, blob.etag);
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError ||
        (revision !== "new" && error instanceof BlobNotFoundError)) throw new PieceConflict();

    // The SDK can report duplicate unconditional creates as a generic Blob error.
    if (revision === "new" && (error?.constructor === BlobError || error instanceof BlobUnknownError)) {
      try {
        await head(path);
        throw new PieceConflict();
      } catch (headError) {
        if (!(headError instanceof BlobNotFoundError)) throw headError;
      }
    }
    throw error;
  }
}

export async function deletePiece(id: string, revision: string) {
  if (revision === "new") throw new PieceConflict();
  const directory = localDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, id);
    return queueLocalWrite(path, async () => {
      await checkLocalRevision(path, revision);
      await rm(/* turbopackIgnore: true */ path, { force: true });
    });
  }
  try {
    await del(blobPath(id), { ifMatch: revision });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError || error instanceof BlobNotFoundError) throw new PieceConflict();
    throw error;
  }
}

export async function piecePhoto(id: string, revision: string | null) {
  const directory = localDirectory();
  if (directory) {
    try {
      const path = join(/* turbopackIgnore: true */ directory, id);
      const file = await open(/* turbopackIgnore: true */ path, "r");
      try {
        const metadata = await file.stat();
        if (revision !== null && localRevision(metadata) !== revision) throw new PieceConflict();
        if (metadata.size <= emptyPiece.length) return null;
        return new Blob([Uint8Array.from(await file.readFile())]).stream();
      } finally {
        await file.close();
      }
    } catch (error) {
      if (!isMissing(error)) throw error;
      if (revision !== null) throw new PieceConflict();
      return null;
    }
  }

  const result = await get(blobPath(id), { access: "private", useCache: false });
  if (result?.statusCode !== 200) {
    if (revision !== null) throw new PieceConflict();
    return null;
  }
  if (revision !== null && result.blob.etag !== revision) {
    await result.stream.cancel();
    throw new PieceConflict();
  }
  if (result.blob.contentType !== "image/webp") {
    await result.stream.cancel();
    return null;
  }
  return result.stream;
}
