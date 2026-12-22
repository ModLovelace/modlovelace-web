import { failure, photoResponse, storageFailure } from "../../../../../lib/server/http";
import { piecePhoto } from "../../../../../lib/server/pieces";
import { hasTreeSession } from "../../../../../lib/server/session";
import { isSlotId } from "../../../../../lib/slots";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await hasTreeSession()) return failure("Ingresa la clave para ver la foto.", 401);
  const { id } = await params;
  if (!isSlotId(id)) return failure("Ese espacio no existe.", 404);

  try {
    const photo = await piecePhoto(id);
    return photo ? photoResponse(photo) : failure("Esta pieza no tiene foto.", 404);
  } catch (error) {
    return storageFailure(error);
  }
}
