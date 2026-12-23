import sharp from "sharp";
import { failure, json, noContent, readBody, sameOrigin, storageFailure } from "../../../../lib/server/http";
import { deletePiece, PieceConflict, savePiece } from "../../../../lib/server/pieces";
import { currentSessionId } from "../../../../lib/server/session";
import { isPieceStyle } from "../../../../lib/piece-styles";
import { isSlotId, slots } from "../../../../lib/slots";

type PieceContext = { params: Promise<{ id: string }> };

const validFormats = new Set(["jpeg", "png", "webp", "heif", "gif"]);
const maxPhotoBytes = 3_900_000;
const changedPiece = "Alguien cambió esta pieza. Revisa el árbol antes de volver a guardar.";

function pieceRevision(request: Request) {
  const revision = request.headers.get("x-piece-revision");
  if (!revision) return failure("Falta la versión de la pieza.", 428);
  // Accept only a single strong Blob ETag, a DEV file revision, or the new-piece marker.
  if (revision.length > 160 || !/^(?:new|"[^" ,*]+"|[0-9]+-[0-9.]+-[0-9]+)$/.test(revision)) {
    return failure(changedPiece, 409);
  }
  return revision;
}

async function authorizeMutation(request: Request) {
  try {
    const currentSession = await currentSessionId();
    if (!currentSession) return failure("Ingresa la clave para abrir el árbol.", 401);
    if (!sameOrigin(request)) return failure("La solicitud debe venir desde esta página.", 403);
    const expectedSession = request.headers.get("x-tree-session");
    if (expectedSession !== null && expectedSession !== currentSession) {
      return failure("La sesión cambió en otra pestaña. Actualiza el árbol.", 409);
    }
    return null;
  } catch (error) {
    return storageFailure(error);
  }
}

export async function PUT(request: Request, { params }: PieceContext) {
  const denied = await authorizeMutation(request);
  if (denied) return denied;
  const { id } = await params;
  const slot = slots.find((candidate) => candidate.id === id);
  if (!slot) return failure("Ese espacio no existe.", 404);
  const revision = pieceRevision(request);
  if (typeof revision !== "string") return revision;

  const type = request.headers.get("content-type");
  if (!type?.toLowerCase().startsWith("multipart/form-data;")) {
    return failure("El formato de la solicitud no es válido.", 415);
  }

  let form: FormData;
  try {
    const body = await readBody(request, 4_000_000);
    if (!body) return failure("La foto es demasiado grande.", 413);
    form = await new Response(body, { headers: { "Content-Type": type } }).formData();
  } catch {
    return failure("No pudimos leer la foto.", 400);
  }

  const photos = form.getAll("photo");
  const photo = photos[0];
  if (photos.length > 1 || typeof photo === "string" || photo?.size === 0) {
    return failure("Selecciona una foto válida.", 400);
  }
  if (photo && photo.size > maxPhotoBytes) return failure("La foto es demasiado grande.", 413);

  const styles = form.getAll("style");
  const style = styles[0];
  if (styles.length > 1 || (style !== undefined && !isPieceStyle(slot.kind, style))) {
    return failure("Ese estilo no corresponde a esta pieza.", 400);
  }

  const photoActions = form.getAll("removePhoto");
  const removePhoto = photoActions[0];
  if (photoActions.length > 1 || (removePhoto !== undefined && removePhoto !== "true" && removePhoto !== "false")) {
    return failure("La acción sobre la foto no es válida.", 400);
  }
  if (photo && removePhoto === "true") return failure("Elige si quieres cambiar o quitar la foto.", 400);

  // An empty legacy form removes the photo. A style-only edit keeps the same bytes.
  let image: Buffer | null | undefined = style === undefined || removePhoto === "true" ? null : undefined;
  if (photo) {
    try {
      const pipeline = sharp(Buffer.from(await photo.arrayBuffer()), { limitInputPixels: 60_000_000 });
      const { format } = await pipeline.metadata();
      if (!format || !validFormats.has(format)) {
        return failure("Usa una foto JPG, PNG, WebP o AVIF.", 415);
      }
      image = await pipeline.rotate()
        .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
    } catch {
      return failure("No pudimos abrir la foto. Prueba con una imagen JPG, PNG o WebP.", 422);
    }
  }

  try {
    return json({ piece: await savePiece(slot, { style, image }, revision) });
  } catch (error) {
    if (error instanceof PieceConflict) return failure(changedPiece, 409);
    return storageFailure(error);
  }
}

export async function DELETE(request: Request, { params }: PieceContext) {
  const denied = await authorizeMutation(request);
  if (denied) return denied;
  const { id } = await params;
  if (!isSlotId(id)) return failure("Ese espacio no existe.", 404);
  const revision = pieceRevision(request);
  if (typeof revision !== "string") return revision;

  try {
    await deletePiece(id, revision);
    return noContent();
  } catch (error) {
    if (error instanceof PieceConflict) return failure(changedPiece, 409);
    return storageFailure(error);
  }
}
