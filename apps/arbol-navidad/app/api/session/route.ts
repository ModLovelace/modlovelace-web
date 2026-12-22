import { failure, json, noContent, readBody, requestProtocol, sameOrigin, storageFailure } from "../../../lib/server/http";
import { currentSessionId, isAccessConfigured, signIn, signOut } from "../../../lib/server/session";

export async function GET() {
  try {
    const sessionId = await currentSessionId();
    return json(sessionId ? { authenticated: true, sessionId } : { authenticated: false });
  } catch (error) {
    return storageFailure(error);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return failure("La solicitud debe venir desde esta página.", 403);
  if (!isAccessConfigured()) return failure("El acceso al árbol aún no está configurado.", 503);

  let input: { password?: unknown } | null;
  try {
    const body = await readBody(request, 2048);
    if (!body) return failure("La solicitud supera el tamaño permitido.", 413);
    input = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return failure("No pudimos leer la solicitud.", 400);
  }

  if (typeof input?.password !== "string") return failure("Escribe la clave del árbol.", 400);
  try {
    const sessionId = await signIn(input.password, requestProtocol(request));
    if (!sessionId) return failure("La clave no es correcta.", 401);
    return json({ authenticated: true, sessionId });
  } catch (error) {
    return storageFailure(error);
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return failure("La solicitud debe venir desde esta página.", 403);
  try {
    await signOut(requestProtocol(request));
    return noContent();
  } catch (error) {
    return storageFailure(error);
  }
}
