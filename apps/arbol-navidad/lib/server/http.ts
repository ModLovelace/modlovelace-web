const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

export function failure(error: string, status: number) {
  return json({ error }, status);
}

export function noContent() {
  return new Response(null, { status: 204, headers: privateHeaders });
}

export function photoResponse(image: ReadableStream<Uint8Array>) {
  return new Response(image, {
    headers: { ...privateHeaders, "Content-Type": "image/webp", "Cross-Origin-Resource-Policy": "same-origin" },
  });
}

export function sameOrigin(request: Request) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  return request.headers.get("origin") === `${requestProtocol(request)}//${host}`;
}

export function requestProtocol(request: Request) {
  if (process.env.VERCEL === "1") return "https:";
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded === "https" || forwarded === "http") return `${forwarded}:`;
  return new URL(request.url).protocol;
}

export async function readBody(request: Request, limit: number) {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && Number(contentLength) > limit) return null;

  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export function storageFailure(error: unknown) {
  console.error("Error de almacenamiento del árbol navideño", error instanceof Error ? error.name : typeof error);
  return failure("El almacenamiento del árbol no está disponible. Vuelve a intentarlo.", 503);
}
