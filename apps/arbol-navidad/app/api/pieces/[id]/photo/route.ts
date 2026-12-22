import { failure, photoResponse, storageFailure } from "../../../../../lib/server/http";
import { piecePhoto, PieceConflict } from "../../../../../lib/server/pieces";
import { requireTreeSession } from "../../../../../lib/server/session";
import { isSlotId } from "../../../../../lib/slots";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireTreeSession();
  if (denied) return denied;
  const { id } = await params;
  if (!isSlotId(id)) return failure("Ese espacio no existe.", 404);

  try {
    const revision = new URL(request.url).searchParams.get("v");
    const photo = await piecePhoto(id, revision);
    return photo ? photoResponse(photo) : failure("Esta pieza no tiene foto.", 404);
  } catch (error) {
    if (error instanceof PieceConflict) return failure("La foto cambió. Actualiza el árbol para verla.", 409);
    return storageFailure(error);
  }
}
