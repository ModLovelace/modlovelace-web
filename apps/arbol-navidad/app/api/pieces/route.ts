import { failure, json, storageFailure } from "../../../lib/server/http";
import { listPieces } from "../../../lib/server/pieces";
import { hasTreeSession } from "../../../lib/server/session";

export async function GET() {
  if (!await hasTreeSession()) return failure("Ingresa la clave para abrir el árbol.", 401);
  try {
    return json({ pieces: await listPieces() });
  } catch (error) {
    return storageFailure(error);
  }
}
