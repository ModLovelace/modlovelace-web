import { json, storageFailure } from "../../../lib/server/http";
import { listPieces } from "../../../lib/server/pieces";
import { requireTreeSession } from "../../../lib/server/session";

export async function GET() {
  const denied = await requireTreeSession();
  if (denied) return denied;
  try {
    return json({ pieces: await listPieces() });
  } catch (error) {
    return storageFailure(error);
  }
}
