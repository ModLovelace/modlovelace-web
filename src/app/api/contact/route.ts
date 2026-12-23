import crypto from "crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";

const MIN_FILL_MS = 2500;
const MAX_TOKEN_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours
const MAX_BODY_BYTES = 16_384;
const BURST_COOLDOWN_MS = 15_000; // 1 valid submission per 15s per IP
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_SUBMISSIONS_PER_WINDOW = 3;
const GENERAL_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_ATTEMPTS_PER_MINUTE = 8; // Anti brute-force / flood
const MAX_TOKEN_REQUESTS_PER_MINUTE = 20; // Anti token endpoint abuse
const DUPLICATE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_ENTRIES = 2000;

interface FormToken {
  issuedAt: number;
  nonce: string;
  sig: string;
}

// In-memory state (zero cost, zero external dependencies, privacy-preserving)
const usedNonces = new Map<string, number>();
const ipSubmissions = new Map<string, number[]>();
const ipAttempts = new Map<string, number[]>();
const ipTokenRequests = new Map<string, number[]>();
const recentPayloads = new Map<string, number>();

let ephemeralFallbackSecret: string | null = null;

function getHmacSecret(): string {
  const explicit = process.env.CONTACT_HMAC_SECRET;
  if (explicit) return explicit;
  if (process.env.RESEND_API_KEY) {
    return crypto
      .createHash("sha256")
      .update(`contact-hmac:${process.env.RESEND_API_KEY}`)
      .digest("hex");
  }
  if (!ephemeralFallbackSecret) {
    ephemeralFallbackSecret =
      process.env.NODE_ENV === "production"
        ? crypto.randomBytes(32).toString("hex")
        : "modlovelace-contact-hmac-local-dev-v1";
  }
  return ephemeralFallbackSecret;
}

const ALLOWED_PROD_HOSTS = new Set([
  "modlovelace.com",
  "www.modlovelace.com",
  "lab.modlovelace.com",
]);

const ALLOWED_LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "lab.localhost"]);

const ALLOWED_FETCH_SITES = new Set(["same-origin", "same-site", "none"]);

function isLocalRuntime(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.CONTACT_DRY_RUN === "1"
  );
}

function getClientIp(request: Request): string {
  const trustEdgeHeaders =
    process.env.VERCEL === "1" ||
    (process.env.NODE_ENV === "production" &&
      process.env.CONTACT_DRY_RUN !== "1");

  if (trustEdgeHeaders) {
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp.slice(0, 64);
    const vercelXff = request.headers.get("x-vercel-forwarded-for");
    if (vercelXff) {
      const first = vercelXff.split(",")[0]?.trim();
      if (first) return first.slice(0, 64);
    }
  }

  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "local";
}

function baseSecurityHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
    Vary: "Origin, Sec-Fetch-Site",
  };
}

function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {}
) {
  return NextResponse.json(body, {
    status: init.status ?? 200,
    headers: {
      ...baseSecurityHeaders(),
      ...(init.headers || {}),
    },
  });
}

function signToken(issuedAt: number, nonce: string, ipKey: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(`${issuedAt}.${nonce}.${ipKey}`)
    .digest("hex");
}

function safeHexEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (!/^[a-f0-9]+$/i.test(a) || !/^[a-f0-9]+$/i.test(b)) return false;
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function pruneMap(map: Map<string, number>, maxAgeMs: number, now: number) {
  for (const [k, ts] of map.entries()) {
    if (now - ts > maxAgeMs) map.delete(k);
  }
  if (map.size > MAX_CACHE_ENTRIES) {
    const excess = map.size - MAX_CACHE_ENTRIES;
    const keys = map.keys();
    for (let i = 0; i < excess; i++) {
      const next = keys.next();
      if (next.done) break;
      map.delete(next.value);
    }
  }
}

function pruneHistory(map: Map<string, number[]>, windowMs: number, now: number) {
  for (const [k, list] of map.entries()) {
    const filtered = list.filter((ts) => now - ts <= windowMs);
    if (filtered.length === 0) {
      map.delete(k);
    } else {
      map.set(k, filtered);
    }
  }
}

function stripHeaderControls(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\0-\x1F\x7F]+/g, " ").trim();
}

function sanitizeMessage(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\0-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isAllowedFetchSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (!site) return true;
  return ALLOWED_FETCH_SITES.has(site);
}

function isAllowedCandidateUrl(
  rawUrl: string,
  request: Request
): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return false;
  try {
    const parsed = new URL(trimmed);
    const candidateHost = parsed.hostname.toLowerCase();

    if (parsed.protocol === "https:" && ALLOWED_PROD_HOSTS.has(candidateHost)) {
      return true;
    }

    if (
      process.env.VERCEL_ENV === "preview" &&
      parsed.protocol === "https:" &&
      candidateHost.endsWith(".vercel.app")
    ) {
      const requestHost = (request.headers.get("host") || "")
        .toLowerCase()
        .split(":")[0];
      if (requestHost && candidateHost === requestHost) {
        return true;
      }
    }

    if (
      isLocalRuntime() &&
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      ALLOWED_LOCAL_HOSTS.has(candidateHost)
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function isAllowedOrigin(
  request: Request,
  requireHeaderOnPost: boolean
): boolean {
  if (!isAllowedFetchSite(request)) return false;

  const origin = request.headers.get("origin");
  if (origin !== null) {
    return isAllowedCandidateUrl(origin, request);
  }

  const referer = request.headers.get("referer");
  if (referer !== null) {
    return isAllowedCandidateUrl(referer, request);
  }

  return !requireHeaderOnPost;
}

const SPAM_KEYWORD_REGEX =
  /\b(viagra|cialis|casino|crypto\s*giveaway|buy\s+backlinks|seo\s+ranking|earn\s+\$\d+|adult\s+dating|porn|forex\s+signals)\b/i;
const HTML_TAG_REGEX = /<(a|script|iframe|img|object)\b/i;
const BBCODE_REGEX = /\[(url|link)=/i;
const URL_COUNT_REGEX = /(https?:\/\/[^\s]+|\bwww\.[^\s]+)/gi;
const REPEATED_CHAR_REGEX = /(.)\1{14,}/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WHATSAPP_REGEX = /^[+\d\s()-]{6,30}$/;

function checkSpamHeuristics(combined: string): string | null {
  if (HTML_TAG_REGEX.test(combined) || BBCODE_REGEX.test(combined)) {
    return "El mensaje contiene etiquetas HTML o enlaces no permitidos.";
  }
  const links = combined.match(URL_COUNT_REGEX) || [];
  if (links.length > 2) {
    return "Por seguridad anti-spam, el mensaje no puede incluir más de 2 enlaces.";
  }
  if (SPAM_KEYWORD_REGEX.test(combined)) {
    return "Tu mensaje fue bloqueado por el filtro anti-spam.";
  }
  if (REPEATED_CHAR_REGEX.test(combined)) {
    return "El mensaje contiene patrones repetitivos no válidos.";
  }
  return null;
}

export async function GET(request: Request) {
  const now = Date.now();
  const ipKey = getClientIp(request);

  if (!isAllowedOrigin(request, false)) {
    return jsonResponse(
      {
        success: false,
        code: "ORIGIN_BLOCKED",
        message: "Origen de solicitud no autorizado.",
      },
      { status: 403 }
    );
  }

  pruneHistory(ipTokenRequests, GENERAL_WINDOW_MS, now);
  const tokenReqs = ipTokenRequests.get(ipKey) || [];
  if (tokenReqs.length >= MAX_TOKEN_REQUESTS_PER_MINUTE) {
    const retryAfter = Math.max(
      1,
      Math.ceil((GENERAL_WINDOW_MS - (now - tokenReqs[0])) / 1000)
    );
    return jsonResponse(
      {
        success: false,
        code: "TOKEN_RATE_LIMIT",
        message: "Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      }
    );
  }
  tokenReqs.push(now);
  ipTokenRequests.set(ipKey, tokenReqs);

  const issuedAt = now;
  const nonce = crypto.randomBytes(12).toString("hex");
  const sig = signToken(issuedAt, nonce, ipKey);

  return jsonResponse(
    { token: { issuedAt, nonce, sig } satisfies FormToken },
    { status: 200 }
  );
}

export async function POST(request: Request) {
  const now = Date.now();
  const ipKey = getClientIp(request);

  try {
    // Capa 1: Fetch Metadata, Origin/Referer estricto, Content-Type y tamaño
    if (!isAllowedOrigin(request, true)) {
      return jsonResponse(
        {
          success: false,
          code: "ORIGIN_BLOCKED",
          message: "Origen de solicitud no autorizado.",
        },
        { status: 403 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return jsonResponse(
        {
          success: false,
          code: "UNSUPPORTED_MEDIA",
          message: "Formato de solicitud inválido. Se esperaba JSON.",
        },
        { status: 415 }
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse(
        {
          success: false,
          code: "PAYLOAD_TOO_LARGE",
          message: "El contenido enviado excede el tamaño máximo permitido.",
        },
        { status: 413 }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Invalid object");
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return jsonResponse(
        {
          success: false,
          code: "INVALID_JSON",
          message: "No se pudo leer la solicitud JSON.",
        },
        { status: 400 }
      );
    }

    // Limitador general anti-ráfaga / fuerza bruta / flood de logs por IP
    pruneHistory(ipAttempts, GENERAL_WINDOW_MS, now);
    const attempts = ipAttempts.get(ipKey) || [];
    if (attempts.length >= MAX_ATTEMPTS_PER_MINUTE) {
      const retryAfter = Math.max(
        1,
        Math.ceil((GENERAL_WINDOW_MS - (now - attempts[0])) / 1000)
      );
      return jsonResponse(
        {
          success: false,
          code: "RATE_LIMIT_BURST",
          message:
            "Demasiadas solicitudes seguidas. Espera un momento e inténtalo nuevamente.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }
    attempts.push(now);
    ipAttempts.set(ipKey, attempts);

    // Capa 2: Doble trampa Honeypot silenciosa (limitada por ipAttempts para evitar flood de logs)
    const website = typeof body.website === "string" ? body.website.trim() : "";
    const companyUrl =
      typeof body.companyUrl === "string" ? body.companyUrl.trim() : "";
    if (website || companyUrl) {
      console.warn("Spam bloqueado vía honeypot:", {
        field: website ? "website" : "companyUrl",
      });
      return jsonResponse({ success: true, note: "ok" }, { status: 200 });
    }

    // Capa 3: Token HMAC firmado + Tiempo mínimo humano + Anti-Replay
    const rawToken = body.formToken as Partial<FormToken> | undefined;
    if (
      !rawToken ||
      typeof rawToken !== "object" ||
      typeof rawToken.issuedAt !== "number" ||
      !Number.isFinite(rawToken.issuedAt) ||
      typeof rawToken.nonce !== "string" ||
      !/^[a-f0-9]{16,64}$/i.test(rawToken.nonce) ||
      typeof rawToken.sig !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          code: "TOKEN_MISSING",
          message:
            "No se pudo verificar la sesión del formulario. Recarga e inténtalo de nuevo.",
        },
        { status: 403 }
      );
    }

    const expectedSig = signToken(rawToken.issuedAt, rawToken.nonce, ipKey);
    if (!safeHexEqual(rawToken.sig, expectedSig)) {
      return NextResponse.json(
        {
          success: false,
          code: "TOKEN_INVALID",
          message: "Token de seguridad inválido.",
        },
        { status: 403 }
      );
    }

    const elapsed = now - rawToken.issuedAt;
    if (elapsed < 0 || elapsed > MAX_TOKEN_AGE_MS) {
      return NextResponse.json(
        {
          success: false,
          code: "TOKEN_EXPIRED",
          message:
            "La sesión del formulario expiró. Intenta enviar nuevamente.",
        },
        { status: 400 }
      );
    }

    if (elapsed < MIN_FILL_MS) {
      return NextResponse.json(
        {
          success: false,
          code: "TOO_FAST",
          message:
            "Envío demasiado rápido. Por favor revisa tu mensaje e inténtalo en unos segundos.",
        },
        { status: 400 }
      );
    }

    pruneMap(usedNonces, MAX_TOKEN_AGE_MS, now);
    if (usedNonces.has(rawToken.nonce)) {
      return NextResponse.json(
        {
          success: false,
          code: "TOKEN_REPLAY",
          message: "Este formulario ya fue procesado.",
        },
        { status: 403 }
      );
    }

    // Capa 4: Rate limiting por IP (cooldown 15s + máx 3 / 15 min)
    pruneHistory(ipSubmissions, WINDOW_MS, now);
    const submissions = ipSubmissions.get(ipKey) || [];
    if (submissions.length > 0) {
      const last = submissions[submissions.length - 1];
      if (now - last < BURST_COOLDOWN_MS) {
        const retryAfter = Math.max(
          1,
          Math.ceil((BURST_COOLDOWN_MS - (now - last)) / 1000)
        );
        return NextResponse.json(
          {
            success: false,
            code: "RATE_LIMIT_COOLDOWN",
            message:
              "Acabas de enviar un mensaje. Espera unos segundos antes de intentar otro.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfter) },
          }
        );
      }
      if (submissions.length >= MAX_SUBMISSIONS_PER_WINDOW) {
        const retryAfter = Math.max(
          1,
          Math.ceil((WINDOW_MS - (now - submissions[0])) / 1000)
        );
        return NextResponse.json(
          {
            success: false,
            code: "RATE_LIMIT_WINDOW",
            message:
              "Alcanzaste el límite de mensajes por ahora. Escríbeme directo si es urgente.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfter) },
          }
        );
      }
    }

    // Capa 5: Validación estricta, sanitización CRLF/XSS y heurística anti-spam
    const name = stripHeaderControls(body.name);
    const company = stripHeaderControls(body.company);
    const email = stripHeaderControls(body.email);
    const whatsapp = stripHeaderControls(body.whatsapp);
    const subject = stripHeaderControls(body.subject) || "Contacto General";
    const message = sanitizeMessage(body.message);

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_NAME",
          message: "Por favor ingresa un nombre válido (2 a 80 caracteres).",
        },
        { status: 400 }
      );
    }

    if (company.length > 100) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_COMPANY",
          message: "El nombre de empresa es demasiado largo.",
        },
        { status: 400 }
      );
    }

    if (subject.length > 120) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_SUBJECT",
          message: "El asunto seleccionado es demasiado largo.",
        },
        { status: 400 }
      );
    }

    if (!email && !whatsapp) {
      return NextResponse.json(
        {
          success: false,
          code: "MISSING_CONTACT",
          message:
            "Por favor completa tu correo o WhatsApp para poder responderte.",
        },
        { status: 400 }
      );
    }

    if (email && (email.length > 120 || !EMAIL_REGEX.test(email))) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_EMAIL",
          message: "Por favor ingresa un correo electrónico válido.",
        },
        { status: 400 }
      );
    }

    if (whatsapp && (whatsapp.length > 30 || !WHATSAPP_REGEX.test(whatsapp))) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_WHATSAPP",
          message: "Por favor ingresa un número de WhatsApp válido.",
        },
        { status: 400 }
      );
    }

    if (message.length < 10 || message.length > 2000) {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_MESSAGE",
          message:
            "Por favor escribe un mensaje de entre 10 y 2000 caracteres.",
        },
        { status: 400 }
      );
    }

    const spamReason = checkSpamHeuristics(`${name} ${company} ${message}`);
    if (spamReason) {
      return NextResponse.json(
        { success: false, code: "SPAM_HEURISTIC", message: spamReason },
        { status: 400 }
      );
    }

    // Deduplicación de payload exacto (30 min)
    pruneMap(recentPayloads, DUPLICATE_TTL_MS, now);
    const payloadHash = crypto
      .createHash("sha256")
      .update(
        `${email.toLowerCase()}|${whatsapp}|${message.toLowerCase().replace(/\s+/g, " ")}`
      )
      .digest("hex");

    if (recentPayloads.has(payloadHash)) {
      return NextResponse.json(
        {
          success: false,
          code: "DUPLICATE_MESSAGE",
          message: "Este mensaje ya fue enviado recientemente.",
        },
        { status: 409 }
      );
    }

    // Guardián previo al consumo de nonce/cuota/dedup (si no hay API key o es dry-run,
    // no se bloquean reintentos ni se descuenta cuota de envíos)
    if (!process.env.RESEND_API_KEY || process.env.CONTACT_DRY_RUN === "1") {
      return NextResponse.json(
        {
          success: false,
          securityPassed: true,
          message:
            "El envío por correo no está configurado en esta demo local. Puedes escribirme directo a enriquerafaelbecerrabocangel@gmail.com.",
        },
        { status: 503 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const recipient =
      process.env.CONTACT_NOTIFICATION_EMAIL ||
      "enriquerafaelbecerrabocangel@gmail.com";
    const timestamp = new Date().toLocaleString("es-PE", {
      timeZone: "America/Lima",
    });

    const safeName = escapeHtml(name);
    const safeCompany = escapeHtml(company);
    const safeEmail = escapeHtml(email);
    const safeWhatsapp = escapeHtml(whatsapp);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message);

    // Plantilla HTML escapada y alineada al acento esmeralda editorial (#007f52)
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #fafaf8; color: #111; padding: 24px; }
            .card { background: #ffffff; border: 1px solid #e2e4df; border-radius: 6px; padding: 28px; max-width: 580px; margin: 0 auto; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
            .header { border-bottom: 2px solid #007f52; padding-bottom: 14px; margin-bottom: 20px; }
            .title { font-size: 18px; font-weight: 600; color: #111; margin: 0; }
            .meta { font-size: 13px; color: #666; margin-top: 4px; font-family: monospace; }
            .field { margin-bottom: 16px; }
            .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #666; font-family: monospace; margin-bottom: 4px; }
            .value { font-size: 14px; color: #222; }
            .message-box { background: #f2f3f0; border-left: 3px solid #007f52; padding: 16px; border-radius: 2px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; color: #111; }
            .footer { margin-top: 24px; padding-top: 14px; border-top: 1px solid #e2e4df; font-size: 12px; color: #777; text-align: center; font-family: monospace; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <h2 class="title">Nuevo contacto desde modlovelace.com</h2>
              <div class="meta">${timestamp} (Hora Perú)</div>
            </div>

            <div class="field">
              <div class="label">Remitente</div>
              <div class="value"><strong>${safeName}</strong> ${safeCompany ? `(${safeCompany})` : ""}</div>
            </div>

            <div class="field">
              <div class="label">Contacto</div>
              <div class="value">
                ${safeEmail ? `Email: &lt;<a href="mailto:${safeEmail}">${safeEmail}</a>&gt;<br>` : ""}
                ${safeWhatsapp ? `WhatsApp: <strong>${safeWhatsapp}</strong>` : ""}
              </div>
            </div>

            <div class="field">
              <div class="label">Sobre qué quiere conversar</div>
              <div class="value">${safeSubject}</div>
            </div>

            <div class="field">
              <div class="label">Mensaje</div>
              <div class="message-box">${safeMessage}</div>
            </div>

            <div class="footer">
              ${safeEmail ? `Puedes responder directamente a este correo para contestar a ${safeName}.` : `Contacto registrado vía WhatsApp: ${safeWhatsapp}`}
            </div>
          </div>
        </body>
      </html>
    `;

    const textContent = `
Nuevo contacto desde modlovelace.com
Fecha: ${timestamp}

Remitente: ${name} ${company ? `(${company})` : ""}
Contacto: ${email || "No indicó email"} | WhatsApp: ${whatsapp || "No indicó WhatsApp"}
Sobre qué quiere conversar: ${subject}

Mensaje:
${message}
    `.trim();

    const { data, error } = await resend.emails.send({
      from: "ModLovelace Web <onboarding@resend.dev>",
      to: [recipient],
      replyTo: email || recipient,
      subject: `[modlovelace.com] ${subject} - ${name}`,
      text: textContent,
      html: htmlContent,
    });

    if (error) {
      console.error("Error al enviar correo con Resend:", error);
      return NextResponse.json(
        {
          success: false,
          message:
            "No se pudo despachar el mensaje por el servicio de correo.",
        },
        { status: 500 }
      );
    }

    // Consumir nonce, cuota de IP y hash de deduplicación SOLO tras envío exitoso
    usedNonces.set(rawToken.nonce, now);
    submissions.push(now);
    ipSubmissions.set(ipKey, submissions);
    recentPayloads.set(payloadHash, now);

    return NextResponse.json({ success: true, id: data?.id });
  } catch (error) {
    console.error("Error interno en api/contact:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error interno del servidor al procesar la solicitud.",
      },
      { status: 500 }
    );
  }
}
