"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowDown, ArrowRight, Camera, Images, Maximize } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { slots } from "../lib/slots";

const Scene = dynamic(() => import("./tree-scene").then((module) => module.TreeScene), {
  ssr: false,
  loading: () => <SceneFallback />,
});

type Slot = (typeof slots)[number];
export type Piece = { id: string; hasPhoto: boolean; revision: string };
type Selection = { slot: Slot; piece?: Piece };
type Session = "checking" | "locked" | "open" | "closing";
type SessionResponse = { authenticated: true; sessionId: string } | { authenticated: false };
type EditorWork = "photo" | "save" | "delete" | "refresh" | null;
const pendingLogout = "christmas-tree-logout-pending";
const pendingLogoutMaxAge = 30 * 24 * 60 * 60;
const logoutChannelName = "christmas-tree-logout";
const unidentifiedLogout = "true";

function readLogoutMarker(): string | null {
  try {
    const marker = localStorage.getItem(pendingLogout);
    if (marker) return marker;
  } catch {
    // The host cookie can keep the marker when local storage is blocked.
  }
  try {
    const prefix = `${pendingLogout}=`;
    return document.cookie.split(";").map((entry) => entry.trim())
      .find((entry) => entry.startsWith(prefix))?.slice(prefix.length) || null;
  } catch {
    return null;
  }
}

function logoutPending(sessionId: string | null = null) {
  const marker = readLogoutMarker();
  return Boolean(marker && (!sessionId || marker === unidentifiedLogout || marker === sessionId));
}

function rememberLogout(marker: string | null) {
  try {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${pendingLogout}=${marker ?? ""}; Path=/; SameSite=Strict; Max-Age=${marker ? pendingLogoutMaxAge : 0}${secure}`;
  } catch {
    // Local storage still keeps the marker if the browser blocks cookies.
  }
  try {
    if (marker) localStorage.setItem(pendingLogout, marker);
    else localStorage.removeItem(pendingLogout);
  } catch {
    // The cookie is already updated before notifying other tabs.
  }
}

function announceLogout(channel: BroadcastChannel | null, state: "pending" | "complete", sessionId: string) {
  try {
    channel?.postMessage({ state, sessionId });
  } catch {
    // A messaging failure must not interrupt the local closure.
  }
}

class RequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...options, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new RequestError(response.status, body?.error ?? "No se pudo completar la solicitud. Intenta de nuevo.");
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error. Intenta de nuevo.";
}

function requestAborted(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function photoUrl(piece: Piece): string {
  return `/api/pieces/${piece.id}/photo?v=${encodeURIComponent(piece.revision)}`;
}

async function preparePhoto(file: File, signal: AbortSignal): Promise<Blob> {
  signal.throwIfAborted();
  const isHeic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  const uploadLimit = 3 * 1024 * 1024;
  if (!file.type.startsWith("image/") && !/\.(heic|heif|jpe?g|png|webp|avif)$/i.test(file.name)) {
    throw new Error("Elige un archivo de imagen.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Elige una foto de hasta 20 MB.");
  }

  let image: ImageBitmap | HTMLImageElement;
  let release: () => void;
  try {
    const bitmap = await createImageBitmap(file);
    image = bitmap;
    release = () => bitmap.close();
  } catch {
    signal.throwIfAborted();
    if (!isHeic) {
      if (file.size <= uploadLimit) return file;
      throw new Error("Tu navegador no puede preparar esta foto. Elige un archivo JPG, PNG o WebP.");
    }

    const src = URL.createObjectURL(file);
    const nativeImage = new window.Image();
    nativeImage.src = src;
    try {
      await nativeImage.decode();
    } catch {
      URL.revokeObjectURL(src);
      signal.throwIfAborted();
      throw new Error("Tu navegador no puede convertir esta foto HEIC. Elige una versión JPG, PNG o WebP.");
    }
    image = nativeImage;
    release = () => URL.revokeObjectURL(src);
  }

  try {
    signal.throwIfAborted();
    const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo preparar la foto. Prueba con otra imagen.");
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const optimized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    signal.throwIfAborted();
    if (optimized && optimized.size <= uploadLimit) return optimized;
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    signal.throwIfAborted();
    if (jpeg && jpeg.size <= uploadLimit) return jpeg;
    throw new Error("No se pudo preparar la foto. Elige otra imagen JPG, PNG o WebP.");
  } finally {
    release();
  }
}

export function SceneFallback() {
  return <div className="scene-fallback" aria-hidden="true">
    <div className="fallback-tree">
      <div className="fallback-tree-canopy" />
      <div className="fallback-tree-canopy" />
      <div className="fallback-tree-canopy" />
      <div className="fallback-tree-trunk" />
    </div>
  </div>;
}

function AccessForm({ onUnlock, error, busy, checking }: {
  onUnlock: (password: string) => void;
  error: string;
  busy: boolean;
  checking: boolean;
}) {
  const [visible, setVisible] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onUnlock(String(data.get("password") ?? ""));
  }

  return <div className="access">
    <div className="access-content">
      <h1>El árbol de <em>Navidad.</em></h1>
      <p>Un lugar para colgar los recuerdos que queremos guardar.</p>
      <form onSubmit={submit} className="access-form">
        <label htmlFor="tree-password">Clave de invitación</label>
        <div className="password-field">
          <input id="tree-password" name="password" type={visible ? "text" : "password"}
            placeholder="Escribe tu clave" autoComplete="current-password" required maxLength={256}
            disabled={checking || busy} />
          <button type="button" className="text-button" onClick={() => setVisible(!visible)}>
            {visible ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button primary-button" disabled={busy || checking}>
          {checking ? "Verificando acceso…" : busy ? "Entrando…" : "Entrar al árbol"}
          {!checking && !busy && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </form>
    </div>
  </div>;
}

function PieceEditor({ selection, working, setWorking, isClosing, onDraftPending, onSaved, onDeleted, onUnauthorized, onRefresh, onPhotoLoaded }: {
  selection: Selection;
  working: EditorWork;
  setWorking: (work: EditorWork) => void;
  isClosing: () => boolean;
  onDraftPending: (pending: boolean) => void;
  onSaved: (piece: Piece) => void;
  onDeleted: (id: string) => void;
  onUnauthorized: () => void;
  onRefresh: (signal: AbortSignal) => Promise<void>;
  onPhotoLoaded: (url: string, source: HTMLImageElement) => void;
}) {
  const [draft, setDraft] = useState<{ file: Blob; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState<"refresh" | "review" | null>(null);
  const [photoAttempt, setPhotoAttempt] = useState(0);
  const [loadedPhoto, setLoadedPhoto] = useState("");
  const [failedPhoto, setFailedPhoto] = useState("");
  const { slot, piece } = selection;
  const isGift = slot.kind === "gift";
  const revision = piece?.revision ?? "new";
  const awaitingRefresh = conflict === "refresh";
  const showCurrent = conflict === "review";
  const savedPhoto = piece?.hasPhoto ? photoUrl(piece) : "";
  const showSavedPhoto = Boolean(savedPhoto && !awaitingRefresh);
  const savedPhotoSrc = photoAttempt ? `${savedPhoto}&retry=${photoAttempt}` : savedPhoto;
  const separateDraft = Boolean(draft && (savedPhoto || conflict));
  const image = showSavedPhoto ? savedPhotoSrc : (!separateDraft && draft?.url) || "";
  const photoFailed = showSavedPhoto && failedPhoto === savedPhotoSrc;
  const currentPhotoVisible = !piece?.hasPhoto || (showSavedPhoto && !photoFailed && loadedPhoto === savedPhotoSrc);
  const waitingForPhoto = showSavedPhoto && !photoFailed && loadedPhoto !== savedPhotoSrc;
  const editorActive = useRef(false);
  const editorRequest = useRef<AbortController | null>(null);

  useLayoutEffect(() => {
    editorActive.current = true;
    return () => {
      editorActive.current = false;
      editorRequest.current?.abort();
      editorRequest.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    onDraftPending(Boolean(draft || removePhoto));
    return () => onDraftPending(false);
  }, [draft, onDraftPending, removePhoto]);

  useEffect(() => {
    if (draft) return () => URL.revokeObjectURL(draft.url);
  }, [draft]);

  function startOperation(work: NonNullable<EditorWork>) {
    if (!editorActive.current || working || editorRequest.current || isClosing()) return;
    const request = new AbortController();
    editorRequest.current = request;
    setError("");
    setWorking(work);
    return request;
  }

  function isCurrent(request: AbortController) {
    return editorActive.current && editorRequest.current === request &&
      !request.signal.aborted && !isClosing();
  }

  function finishOperation(request: AbortController) {
    if (!isCurrent(request)) return;
    editorRequest.current = null;
    setWorking(null);
  }

  async function selectPhoto(file?: File) {
    if (!file) return;
    const request = startOperation("photo");
    if (!request) return;
    try {
      const prepared = await preparePhoto(file, request.signal);
      if (!isCurrent(request)) return;
      setDraft({ file: prepared, url: URL.createObjectURL(prepared) });
      setRemovePhoto(false);
    } catch (error) {
      if (isCurrent(request)) setError(errorMessage(error));
    } finally {
      finishOperation(request);
    }
  }

  async function refreshCurrentPiece(afterConflict: boolean, request: AbortController) {
    try {
      await onRefresh(request.signal);
      if (!isCurrent(request)) return;
      setPhotoAttempt((attempt) => attempt + 1);
      if (afterConflict) setConflict("review");
      setError("");
    } catch (error) {
      if (!isCurrent(request) || requestAborted(error)) return;
      if (error instanceof RequestError && error.status === 401) onUnauthorized();
      else setError("No pudimos cargar la versión actual. Vuelve a intentarlo.");
    }
  }

  async function handleMutationError(error: unknown, request: AbortController) {
    if (!isCurrent(request)) return;
    if (error instanceof RequestError && error.status === 401) {
      onUnauthorized();
    } else if (error instanceof RequestError && error.status === 409) {
      setConflict("refresh");
      setConfirmDelete(false);
      setRemovePhoto(false);
      await refreshCurrentPiece(true, request);
    } else {
      setError(errorMessage(error));
    }
  }

  async function save() {
    if (awaitingRefresh || !currentPhotoVisible) return;
    const request = startOperation("save");
    if (!request) return;
    const data = new FormData();
    if (draft) {
      data.append("photo", draft.file, draft.file instanceof File ? draft.file.name : "recuerdo.webp");
    }
    try {
      const body = await requestJson<{ piece: Piece }>(`/api/pieces/${slot.id}`, {
        method: "PUT", headers: { "X-Piece-Revision": revision }, body: data, signal: request.signal,
      });
      if (!isCurrent(request)) return;
      setDraft(null);
      setRemovePhoto(false);
      setConflict(null);
      onSaved(body.piece);
    } catch (error) {
      await handleMutationError(error, request);
    } finally {
      finishOperation(request);
    }
  }

  async function remove() {
    if (awaitingRefresh || !currentPhotoVisible) return;
    const request = startOperation("delete");
    if (!request) return;
    try {
      await requestJson(`/api/pieces/${slot.id}`, {
        method: "DELETE", headers: { "X-Piece-Revision": revision }, signal: request.signal,
      });
      if (!isCurrent(request)) return;
      setDraft(null);
      setRemovePhoto(false);
      setConfirmDelete(false);
      setConflict(null);
      onDeleted(slot.id);
    } catch (error) {
      await handleMutationError(error, request);
    } finally {
      finishOperation(request);
    }
  }

  async function retryRefresh() {
    const request = startOperation("refresh");
    if (!request) return;
    try {
      await refreshCurrentPiece(conflict !== null, request);
    } finally {
      finishOperation(request);
    }
  }

  return <>
    <div className="editor-heading">
      <span className="panel-kicker">{isGift ? "Al pie del árbol" : "Entre las ramas"}</span>
      <h2>{slot.label}</h2>
    </div>
    {separateDraft && showSavedPhoto && <span className="position-label">Foto guardada</span>}
    <div className="photo-preview" data-kind={slot.kind} style={{ "--piece-color": slot.color } as React.CSSProperties}>
      {image && !photoFailed ? <Image key={image} src={image} alt={`Foto de ${slot.label.toLowerCase()}`} fill
        sizes="(max-width: 820px) 85vw, 340px" loading="eager" unoptimized
        style={waitingForPhoto ? { visibility: "hidden" } : undefined}
        onLoad={(event) => {
          if (!showSavedPhoto || !editorActive.current || isClosing()) return;
          setLoadedPhoto(image);
          if (slot.kind === "ornament") onPhotoLoaded(savedPhoto, event.currentTarget);
        }}
        onError={() => {
          if (showSavedPhoto && editorActive.current && !isClosing()) setFailedPhoto(image);
        }} /> : null}
      {(!image || waitingForPhoto || photoFailed) &&
        <span className="photo-placeholder">
          <span className={isGift ? "gift-icon" : "ornament-icon"} aria-hidden="true" />
          {photoFailed ? "No pudimos cargar la foto guardada" :
            awaitingRefresh ? "Actualizando la pieza…" :
            waitingForPhoto ? "Cargando foto guardada…" :
            piece ? "Espacio para una foto" : "Agrega una foto si quieres"}
        </span>}
    </div>
    {separateDraft && draft && <div className="draft-photo">
      <span className="position-label">Tu foto pendiente</span>
      <div className="photo-preview">
        <Image key={draft.url} src={draft.url} alt="Vista previa de tu foto pendiente" fill sizes="145px" unoptimized />
      </div>
    </div>}
    <div className="photo-actions">
      <label className="button outline-button file-button">
        <Images size={16} aria-hidden="true" />
        Elegir foto
        <input type="file" accept="image/*,.heic,.heif" disabled={working !== null || awaitingRefresh}
          onChange={(event) => {
            void selectPhoto(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }} />
      </label>
      <label className="button outline-button file-button">
        <Camera size={16} aria-hidden="true" />
        Tomar foto
        <input type="file" accept="image/*" capture="environment" disabled={working !== null || awaitingRefresh}
          onChange={(event) => {
            void selectPhoto(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }} />
      </label>
    </div>
    {!conflict && (draft || (showSavedPhoto && !removePhoto)) &&
      <button className="text-button remove-photo" type="button" onClick={() => {
        if (draft) setDraft(null);
        else setRemovePhoto(true);
      }} disabled={working !== null || (!draft && !currentPhotoVisible)}>
        {draft ? "Quitar foto seleccionada" : "Quitar foto"}
      </button>}
    {removePhoto && !draft && <div className="confirm-delete">
      <p>La foto se quitará cuando guardes.</p>
      <button className="text-button remove-photo" type="button"
        onClick={() => setRemovePhoto(false)} disabled={working !== null}>Conservar foto</button>
    </div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {((awaitingRefresh && error) || photoFailed) && <button type="button" className="button outline-button"
      onClick={() => void retryRefresh()} disabled={working !== null}>Actualizar pieza</button>}
    {showCurrent && <div className="confirm-delete">
      <p className="form-error" role="alert">
        {currentPhotoVisible ? "Alguien cambió esta ubicación. Estás viendo la versión actual." :
          "Alguien cambió esta ubicación. Revisa la foto guardada antes de reemplazarla."}
      </p>
      {draft && <>
        <p>Tu foto sigue lista. Puedes guardarla o descartarla.</p>
        <button type="button" className="text-button" onClick={() => {
          setDraft(null);
        }} disabled={working !== null}>Descartar mi foto</button>
      </>}
      {!draft && <button type="button" className="text-button" onClick={() => setConflict(null)}
        disabled={working !== null || !currentPhotoVisible}>Revisado</button>}
    </div>}
    <button type="button" className="button primary-button save-button" onClick={() => void save()}
      disabled={working !== null || awaitingRefresh || !currentPhotoVisible || (showCurrent && !draft) ||
        (!!piece && !draft && !removePhoto)}>
      {working === "photo" ? "Preparando foto…" : working === "save" ? "Guardando…" :
        showCurrent && draft ? "Guardar mi foto" :
        piece ? "Guardar cambios" : isGift ? "Colocar regalo" : "Colgar adorno"}
    </button>
    {piece && !conflict && (confirmDelete ?
      <div className="confirm-delete" role="group" aria-label="Confirmar eliminación">
        <p>¿Quitar {isGift ? "este regalo" : "este adorno"} del árbol{piece.hasPhoto ? " junto con su foto" : ""}?</p>
        <button type="button" className="text-button" onClick={() => setConfirmDelete(false)} disabled={working !== null}>Cancelar</button>
        <button type="button" className="text-button delete-button" onClick={() => void remove()}
          disabled={working !== null || !currentPhotoVisible}>
          {working === "delete" ? "Quitando…" : "Sí, quitar"}
        </button>
      </div> : <button type="button" className="text-button delete-button delete-trigger"
        onClick={() => setConfirmDelete(true)} disabled={working !== null || !currentPhotoVisible}>
        Quitar {isGift ? "regalo" : "adorno"}
      </button>)}
  </>;
}

export function TreeExperience() {
  const [session, setSession] = useState<Session>("checking");
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [selected, setSelected] = useState(slots[0].id);
  const [kind, setKind] = useState<Slot["kind"]>("ornament");
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState<EditorWork>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);
  const [frameRequest, setFrameRequest] = useState(0);
  const [scenePhoto, setScenePhoto] = useState<{ url: string; source: HTMLImageElement } | null>(null);
  const sessionRequest = useRef<AbortController | null>(null);
  const piecesRequest = useRef<AbortController | null>(null);
  const sessionCheck = useRef<AbortController | null>(null);
  const logoutChannel = useRef<BroadcastChannel | null>(null);
  const currentSession = useRef<Session>("checking");
  const sessionIdentity = useRef<string | null>(null);
  const closingSession = useRef(false);
  const draftPending = useRef(false);
  const currentSlot = slots.find((slot) => slot.id === selected) ?? slots[0];
  const currentPiece = pieces.find((piece) => piece.id === currentSlot.id);

  const updateSession = useCallback((next: Session) => {
    currentSession.current = next;
    setSession(next);
  }, []);

  const isClosing = useCallback(() => closingSession.current || logoutPending(sessionIdentity.current), []);

  const clearSession = useCallback((confirmed = false) => {
    if (!confirmed && isClosing()) return;
    sessionCheck.current?.abort();
    piecesRequest.current?.abort();
    closingSession.current = false;
    sessionIdentity.current = null;
    updateSession("locked");
    setPieces([]);
    setLoaded(false);
    setWorking(null);
    setStatus("");
    setScenePhoto(null);
  }, [isClosing, updateSession]);

  const enterClosing = useCallback((marker: string = unidentifiedLogout) => {
    if (!sessionIdentity.current && marker !== unidentifiedLogout) sessionIdentity.current = marker;
    closingSession.current = true;
    sessionCheck.current?.abort();
    piecesRequest.current?.abort();
    updateSession("closing");
    setScenePhoto(null);
  }, [updateSession]);

  const finishLogout = useCallback(async () => {
    const sessionId = sessionIdentity.current;
    sessionRequest.current?.abort();
    const request = new AbortController();
    sessionRequest.current = request;
    setBusy(true);
    setError("");
    try {
      if (!sessionId) {
        if (readLogoutMarker() === unidentifiedLogout) rememberLogout(null);
        clearSession(true);
        return;
      }
      await requestJson("/api/session", {
        method: "DELETE", headers: { "X-Tree-Session": sessionId }, signal: request.signal,
      });
      if (request.signal.aborted) return;
      if (readLogoutMarker() === sessionId) rememberLogout(null);
      clearSession(true);
      announceLogout(logoutChannel.current, "complete", sessionId);
    } catch (error) {
      if (request.signal.aborted) return;
      if (error instanceof RequestError && error.status === 409) {
        if (readLogoutMarker() === sessionId) rememberLogout(null);
        clearSession(true);
        setError("La sesión cambió en otra pestaña. Ingresa la clave para volver al árbol.");
      } else {
        setError("No pudimos cerrar la sesión. Vuelve a intentarlo.");
      }
    } finally {
      if (sessionRequest.current === request) sessionRequest.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }, [clearSession]);

  const refreshPieces = useCallback(async (editorSignal?: AbortSignal) => {
    piecesRequest.current?.abort();
    const request = new AbortController();
    piecesRequest.current = request;
    const abortFromEditor = () => request.abort();
    if (editorSignal?.aborted) abortFromEditor();
    else editorSignal?.addEventListener("abort", abortFromEditor, { once: true });

    function ensureActive() {
      if (isClosing()) request.abort();
      request.signal.throwIfAborted();
    }

    try {
      ensureActive();
      const body = await requestJson<{ pieces: Piece[] }>("/api/pieces", { signal: request.signal });
      ensureActive();
      setPieces(body.pieces);
    } catch (error) {
      ensureActive();
      throw error;
    } finally {
      editorSignal?.removeEventListener("abort", abortFromEditor);
      if (piecesRequest.current === request) piecesRequest.current = null;
    }
  }, [isClosing]);

  const loadPieces = useCallback(async () => {
    setError("");
    try {
      await refreshPieces();
      if (isClosing()) return;
      setLoaded(true);
    } catch (error) {
      if (requestAborted(error) || isClosing()) return;
      if (error instanceof RequestError && error.status === 401) clearSession();
      setError(errorMessage(error));
    }
  }, [clearSession, isClosing, refreshPieces]);

  useEffect(() => {
    const controller = new AbortController();
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel === "function") channel = new BroadcastChannel(logoutChannelName);
    } catch {
      // Storage events and foreground checks still cover logout.
    }
    logoutChannel.current = channel;

    const confirmedDuringStartup = new Set<string>();

    function observePendingLogout(marker: string) {
      if (closingSession.current) return;
      controller.abort();
      sessionRequest.current?.abort();
      setBusy(false);
      enterClosing(marker);
      setError("Puedes completar el cierre desde esta pestaña.");
    }

    function observeConfirmedLogout() {
      controller.abort();
      sessionRequest.current?.abort();
      setBusy(false);
      setError("");
      clearSession(true);
    }

    function checkSharedSession() {
      const observedIdentity = sessionIdentity.current;
      const marker = readLogoutMarker();
      if (marker && (!observedIdentity || marker === observedIdentity || marker === unidentifiedLogout)) {
        observePendingLogout(marker);
        return;
      }
      const observed = currentSession.current;
      if ((observed !== "open" && observed !== "closing") ||
          (sessionCheck.current && !sessionCheck.current.signal.aborted)) return;

      const check = new AbortController();
      sessionCheck.current = check;
      function confirmIfCurrent() {
        if (!check.signal.aborted && currentSession.current === observed &&
            sessionIdentity.current === observedIdentity && !logoutPending(observedIdentity)) observeConfirmedLogout();
      }
      void requestJson<SessionResponse>("/api/session", { signal: check.signal })
        .then((body) => { if (!body.authenticated || body.sessionId !== observedIdentity) confirmIfCurrent(); })
        .catch((error: unknown) => {
          if (error instanceof RequestError && error.status === 401) confirmIfCurrent();
        })
        .finally(() => { if (sessionCheck.current === check) sessionCheck.current = null; });
    }

    function syncLogout(state: "pending" | "complete", sessionId: string) {
      if (sessionId === unidentifiedLogout) {
        checkSharedSession();
      } else if (sessionId === sessionIdentity.current) {
        if (state === "pending") observePendingLogout(sessionId);
        else observeConfirmedLogout();
      } else if (currentSession.current === "checking") {
        if (state === "complete") confirmedDuringStartup.add(sessionId);
        else if (readLogoutMarker() === sessionId) observePendingLogout(sessionId);
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== pendingLogout) return;
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch {
        return;
      }
      if (event.newValue) syncLogout("pending", event.newValue);
      else if (event.oldValue) syncLogout("complete", event.oldValue);
    }

    function onMessage(event: MessageEvent<unknown>) {
      if (!event.data || typeof event.data !== "object") return;
      const { state, sessionId } = event.data as { state?: unknown; sessionId?: unknown };
      if ((state === "pending" || state === "complete") && typeof sessionId === "string") syncLogout(state, sessionId);
    }

    function onVisibility() {
      if (document.visibilityState === "visible") checkSharedSession();
    }

    channel?.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", checkSharedSession);
    document.addEventListener("visibilitychange", onVisibility);
    const startupMarker = readLogoutMarker();
    if (startupMarker) {
      queueMicrotask(() => {
        if (controller.signal.aborted) return;
        enterClosing(startupMarker);
        void finishLogout();
      });
    } else {
      requestJson<SessionResponse>("/api/session", { signal: controller.signal })
        .then((body) => {
          if (controller.signal.aborted) return;
          if (body.authenticated && confirmedDuringStartup.has(body.sessionId)) {
            observeConfirmedLogout();
            return;
          }
          const marker = readLogoutMarker();
          if (marker && (!body.authenticated || marker === body.sessionId || marker === unidentifiedLogout)) {
            observePendingLogout(marker);
            return;
          }
          sessionIdentity.current = body.authenticated ? body.sessionId : null;
          updateSession(body.authenticated ? "open" : "locked");
          if (body.authenticated) void loadPieces();
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || logoutPending()) return;
          updateSession("locked");
          setError(errorMessage(error));
        });
    }
    return () => {
      controller.abort();
      sessionRequest.current?.abort();
      piecesRequest.current?.abort();
      sessionCheck.current?.abort();
      if (logoutChannel.current === channel) logoutChannel.current = null;
      channel?.close();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", checkSharedSession);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [clearSession, enterClosing, finishLogout, loadPieces, updateSession]);

  async function unlock(password: string) {
    if (logoutPending()) return;
    const request = new AbortController();
    sessionRequest.current = request;
    setBusy(true);
    setError("");
    try {
      const body = await requestJson<{ sessionId: string }>("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        signal: request.signal,
      });
      if (request.signal.aborted || logoutPending(body.sessionId)) return;
      sessionIdentity.current = body.sessionId;
      updateSession("open");
      await loadPieces();
    } catch (error) {
      if (!request.signal.aborted) setError(errorMessage(error));
    } finally {
      if (sessionRequest.current === request) sessionRequest.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  function lock() {
    const marker = sessionIdentity.current ?? unidentifiedLogout;
    rememberLogout(marker);
    enterClosing(marker);
    announceLogout(logoutChannel.current, "pending", marker);
    void finishLogout();
  }

  function select(slot: Slot) {
    if (working !== null) return;
    if (slot.id !== selected) {
      if (draftPending.current && !window.confirm("Tienes cambios de foto sin guardar. ¿Descartarlos y cambiar de ubicación?")) return;
      draftPending.current = false;
      setScenePhoto(null);
    }
    setSelected(slot.id);
    setKind(slot.kind);
    setStatus("");
  }

  function chooseKind(nextKind: Slot["kind"]) {
    const openSlot = slots.find((slot) =>
      slot.kind === nextKind && !pieces.some((piece) => piece.id === slot.id));
    const nextSlot = openSlot ?? slots.find((slot) => slot.kind === nextKind);
    if (nextSlot) select(nextSlot);
  }

  function saved(piece: Piece) {
    setPieces((current) => [...current.filter((item) => item.id !== piece.id), piece]);
    setStatus("Guardado en el árbol.");
    if (piece.revision !== currentPiece?.revision) setScenePhoto(null);
  }

  function deleted(id: string) {
    setPieces((current) => current.filter((item) => item.id !== id));
    setStatus("Retirado del árbol.");
    setScenePhoto(null);
  }

  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleSceneUnavailable = useCallback(() => setSceneUnavailable(true), []);
  const handleDraftPending = useCallback((pending: boolean) => { draftPending.current = pending; }, []);
  const open = session === "open";

  if (session === "closing") {
    return <main className="experience closing-view">
      <div className="access-content">
        <h1 role="status">{error ? "Cierre de sesión pendiente" : "Cerrando sesión…"}</h1>
        {error && <>
          <p role="alert">{error}</p>
          <button type="button" className="button primary-button" onClick={() => void finishLogout()} disabled={busy}>
            Reintentar cierre
          </button>
        </>}
      </div>
    </main>;
  }

  return <main className={open ? "experience is-open" : "experience is-locked"}>
    <header className="masthead">
      <a href="https://modlovelace.com" className="home-link"><span aria-hidden="true">✧</span> ModLovelace</a>
      {open && <button type="button" className="button outline-button lock-button" onClick={lock}
        disabled={working === "save" || working === "delete"}>Cerrar sesión</button>}
    </header>

    <div className="tree-layout">
      {!open && <AccessForm onUnlock={(password) => void unlock(password)} busy={busy}
        error={error} checking={session === "checking"} />}
      <section className="stage" aria-label="Árbol de Navidad en tres dimensiones">
        <div className="stage-backdrop" aria-hidden="true" />
        {open && <div className="stage-heading"><h1>El árbol de <em>Navidad.</em></h1></div>}
        {session !== "checking" && (!sceneUnavailable ?
          <Scene interactive={open && loaded} pieces={pieces} selected={selected}
            frameRequest={frameRequest}
            selectedPhoto={currentPiece?.hasPhoto && scenePhoto?.url === photoUrl(currentPiece) ? scenePhoto.source : undefined}
            onSelect={(id) => {
              const slot = slots.find((item) => item.id === id);
              if (slot) select(slot);
            }}
            onReady={handleSceneReady} onUnavailable={handleSceneUnavailable} /> : <SceneFallback />)}
        {open && <div className="stage-controls">
          {sceneReady && !sceneUnavailable && <p className="stage-hint">
            <span className="pointer-hint">Arrastra para girar · Rueda para acercar · Botón derecho para desplazar</span>
            <span className="touch-hint">Un dedo para girar · Dos para acercar y desplazar</span>
          </p>}
          <div className="stage-actions">
            {sceneReady && !sceneUnavailable && <button type="button" className="button outline-button"
              onClick={() => setFrameRequest((request) => request + 1)}>
              <Maximize size={16} aria-hidden="true" /> Árbol completo
            </button>}
            <a className="button primary-button stage-editor-link" href="#decoracion-arbol">
              Decorar <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </div>}
      </section>

      {open && <aside id="decoracion-arbol" className="editor" aria-label="Decoración del árbol" tabIndex={-1}>
        {error && <p className="form-error" role="alert">{error}</p>}
        {!loaded ? (
          <div className="editor-heading">
            <h2>{error ? "No pudimos cargar el árbol" : "Cargando tus recuerdos…"}</h2>
            {error && <button type="button" className="button outline-button" onClick={() => void loadPieces()}>Reintentar</button>}
          </div>
        ) : <>
          <div className="piece-types" role="group" aria-label="Tipo de pieza">
            <button type="button" className="button" aria-pressed={kind === "ornament"} disabled={working !== null}
              onClick={() => { if (kind !== "ornament") chooseKind("ornament"); }}>Adornos</button>
            <button type="button" className="button" aria-pressed={kind === "gift"} disabled={working !== null}
              onClick={() => { if (kind !== "gift") chooseKind("gift"); }}>Regalos</button>
          </div>
          <label className="position-label" htmlFor="tree-slot">Ubicación</label>
          <select id="tree-slot" value={currentSlot.id} disabled={working !== null} onChange={(event) => {
            const slot = slots.find((candidate) => candidate.id === event.currentTarget.value);
            if (slot) select(slot);
          }}>
            {slots.filter((slot) => slot.kind === kind).map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}{pieces.some((piece) => piece.id === slot.id) ? " · colocado" : ""}
              </option>
            ))}
          </select>
          <PieceEditor key={currentSlot.id} working={working} setWorking={setWorking} isClosing={isClosing}
            onDraftPending={handleDraftPending}
            selection={{ slot: currentSlot, piece: currentPiece }} onSaved={saved}
            onDeleted={deleted} onUnauthorized={clearSession} onRefresh={(signal) => {
              signal.throwIfAborted();
              setScenePhoto(null);
              return refreshPieces(signal);
            }}
            onPhotoLoaded={(url, source) => setScenePhoto({ url, source })} />
          <p className="editor-status" role="status">{status}</p>
        </>}
      </aside>}
    </div>
  </main>;
}
