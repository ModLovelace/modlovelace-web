import sharp from "sharp";
import { failure, json, noContent, readBody, sameOrigin, storageFailure } from "../../../../lib/server/http";
import { deletePiece, savePiece } from "../../../../lib/server/pieces";
import { hasTreeSession } from "../../../../lib/server/session";
import { isSlotId } from "../../../../lib/slots";

type PieceContext = { params: Promise<{ id: string }> };

const validFormats = new Set(["jpeg", "png", "webp", "heif", "gif"]);
const maxPhotoBytes = 3_900_000;

export async function PUT(request: Request, { params }: PieceContext) {
  if (!await hasTreeSession()) return failure("Ingresa la clave para abrir el árbol.", 401);
  if (!sameOrigin(request)) return failure("La solicitud debe venir desde esta página.", 403);
  const { id } = await params;
  if (!isSlotId(id)) return failure("Ese espacio no existe.", 404);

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

  let image: Buffer | null = null;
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
    return json({ piece: await savePiece(id, image) });
  } catch (error) {
    return storageFailure(error);
  }
}

export async function DELETE(request: Request, { params }: PieceContext) {
  if (!await hasTreeSession()) return failure("Ingresa la clave para abrir el árbol.", 401);
  if (!sameOrigin(request)) return failure("La solicitud debe venir desde esta página.", 403);
  const { id } = await params;
  if (!isSlotId(id)) return failure("Ese espacio no existe.", 404);

  try {
    await deletePiece(id);
    return noContent();
  } catch (error) {
    return storageFailure(error);
  }
}
