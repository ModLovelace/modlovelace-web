import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, open, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { join } from "node:path";
import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, BlobUnknownError, del, get, head, list, put } from "@vercel/blob";
import { defaultPieceStyle, isPieceStyle, type PieceStyle } from "../piece-styles";
import { slots } from "../slots";
import { isMissing, localDirectory } from "./local-storage";

const prefix = "arbol-navidad/v1/";
const pieceContentType = "application/vnd.modlovelace.arbol-navidad.v2.";
const pieceMagic = Buffer.from("ANP2");
const styleOffset = pieceMagic.length + 16;
const headerBytes = 32;
const legacyEmptyBytes = 2;
const localWrites = new Map<string, Promise<unknown>>();

type Slot = (typeof slots)[number];
type PieceEdit = { style?: PieceStyle; image: Buffer | null | undefined };
type Piece = { id: string; hasPhoto: boolean; revision: string; style: PieceStyle };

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

function encodePiece(style: PieceStyle, photo: Buffer | null) {
  // The write nonce ensures even a style-only change receives a new Blob ETag.
  const header = Buffer.alloc(headerBytes);
  pieceMagic.copy(header);
  randomBytes(16).copy(header, pieceMagic.length);
  header.write(style, styleOffset, "ascii");
  return photo ? Buffer.concat([header, photo]) : header;
}

function storedStyle(kind: Slot["kind"], value: string) {
  if (!isPieceStyle(kind, value)) throw new Error("Invalid stored piece style");
  return value;
}

function mediaType(contentType: string) {
  return contentType.split(";", 1)[0].trim();
}

async function readLocalHeader(file: FileHandle) {
  const header = Buffer.alloc(headerBytes);
  const { bytesRead } = await file.read(header, 0, header.length, 0);
  if (!header.subarray(0, pieceMagic.length).equals(pieceMagic)) return null;
  if (bytesRead !== header.length) throw new Error("Incomplete stored piece header");
  return header.toString("ascii", styleOffset).replace(/\0+$/, "");
}

function blobPiece(slot: Slot, metadata: { contentType: string; size: number; etag: string }): Piece {
  const type = mediaType(metadata.contentType);
  const styled = type.startsWith(pieceContentType);
  const [style, photo] = type.slice(pieceContentType.length).split(".");
  if (styled && photo !== "photo" && photo !== "empty") throw new Error("Invalid stored piece metadata");
  return {
    id: slot.id,
    hasPhoto: styled ? photo === "photo" : metadata.size > legacyEmptyBytes,
    revision: metadata.etag,
    style: styled ? storedStyle(slot.kind, style) : defaultPieceStyle(slot.kind),
  };
}

async function readLocalPiece(slot: Slot, path: string): Promise<Piece | null> {
  try {
    const file = await open(/* turbopackIgnore: true */ path, "r");
    try {
      const metadata = await file.stat();
      const header = await readLocalHeader(file);
      return {
        id: slot.id,
        hasPhoto: metadata.size > (header === null ? legacyEmptyBytes : headerBytes),
        revision: localRevision(metadata),
        style: header === null ? defaultPieceStyle(slot.kind) : storedStyle(slot.kind, header),
      };
    } finally {
      await file.close();
    }
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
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
    const localIds = new Set(entries.filter((entry) => entry.isFile()).map((entry) => entry.name));
    const pieces = await Promise.all(slots.filter((slot) => localIds.has(slot.id)).map((slot) =>
      readLocalPiece(slot, join(/* turbopackIgnore: true */ directory, slot.id)),
    ));
    return pieces.filter((piece) => piece !== null);
  }

  const pieces: Piece[] = [];
  const slotsById = new Map(slots.map((slot) => [slot.id, slot]));
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, limit: 100, cursor });
    const pagePieces = await Promise.all(page.blobs.map(async ({ pathname }) => {
      const slot = slotsById.get(pathname.slice(prefix.length));
      if (!slot) return null;
      try {
        return blobPiece(slot, await head(pathname));
      } catch (error) {
        if (error instanceof BlobNotFoundError) return null;
        throw error;
      }
    }));
    pieces.push(...pagePieces.filter((piece) => piece !== null));
    cursor = page.cursor;
  } while (cursor);
  return pieces;
}

async function resolvePhoto(id: string, revision: string, image: PieceEdit["image"]) {
  if (image !== undefined) return image;
  if (revision === "new") return null;
  const existing = await piecePhoto(id, revision);
  return existing ? Buffer.from(await new Response(existing).arrayBuffer()) : null;
}

export async function savePiece(slot: Slot, edit: PieceEdit, revision: string) {
  const { id, kind } = slot;
  const directory = localDirectory();
  if (directory) {
    const path = join(/* turbopackIgnore: true */ directory, id);
    return queueLocalWrite(path, async () => {
      const current = await readLocalPiece(slot, path);
      if ((current?.revision ?? "new") !== revision) throw new PieceConflict();
      const style = edit.style ?? current?.style ?? defaultPieceStyle(kind);
      const photo = await resolvePhoto(id, revision, edit.image);
      await mkdir(/* turbopackIgnore: true */ directory, { recursive: true, mode: 0o700 });
      const temporary = join(/* turbopackIgnore: true */ directory, `.${randomUUID()}.tmp`);
      try {
        await writeFile(/* turbopackIgnore: true */ temporary, encodePiece(style, photo), { mode: 0o600 });
        const metadata = await stat(/* turbopackIgnore: true */ temporary);
        await rename(/* turbopackIgnore: true */ temporary, /* turbopackIgnore: true */ path);
        return { id, style, hasPhoto: photo !== null, revision: localRevision(metadata) };
      } finally {
        await rm(/* turbopackIgnore: true */ temporary, { force: true });
      }
    });
  }

  const path = blobPath(id);
  try {
    let style = edit.style;
    if (style === undefined && revision !== "new") {
      const existing = blobPiece(slot, await head(path));
      if (existing.revision !== revision) throw new PieceConflict();
      style = existing.style;
    }
    style ??= defaultPieceStyle(kind);
    const photo = await resolvePhoto(id, revision, edit.image);
    const blob = await put(path, encodePiece(style, photo), {
      access: "private",
      addRandomSuffix: false,
      ...(revision === "new" ? { allowOverwrite: false } : { ifMatch: revision }),
      contentType: `${pieceContentType}${style}.${photo ? "photo" : "empty"}`,
    });
    return { id, style, hasPhoto: photo !== null, revision: blob.etag };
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
        const header = await readLocalHeader(file);
        if (metadata.size <= (header === null ? legacyEmptyBytes : headerBytes)) return null;
        const content = await file.readFile();
        const photo = header === null ? content : content.subarray(headerBytes);
        return new Blob([Uint8Array.from(photo)]).stream();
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
  const type = mediaType(result.blob.contentType);
  if (type === "image/webp") return result.stream;
  if (type.startsWith(pieceContentType) && type.endsWith(".photo")) return skipPieceHeader(result.stream);
  await result.stream.cancel();
  if (type === "application/json" || (type.startsWith(pieceContentType) && type.endsWith(".empty"))) return null;
  throw new Error("Unknown stored piece photo type");
}

function skipPieceHeader(stream: ReadableStream<Uint8Array>) {
  let remaining = headerBytes;
  return stream.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      const skipped = Math.min(remaining, chunk.byteLength);
      remaining -= skipped;
      if (skipped < chunk.byteLength) controller.enqueue(chunk.subarray(skipped));
    },
  }));
}
