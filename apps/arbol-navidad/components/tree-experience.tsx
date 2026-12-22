"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowRight, Camera, Images } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { slots } from "../lib/slots";

const Scene = dynamic(() => import("./tree-scene").then((module) => module.TreeScene), {
  ssr: false,
  loading: () => <SceneFallback />,
});

type Slot = (typeof slots)[number];
export type Piece = { id: string; hasPhoto: boolean; revision: string };
type Selection = { slot: Slot; piece?: Piece };
type Session = "checking" | "locked" | "open";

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

function photoUrl(piece: Piece): string {
  return `/api/pieces/${piece.id}/photo?v=${encodeURIComponent(piece.revision)}`;
}

async function preparePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") && !/\.(heic|heif|jpe?g|png|webp|avif)$/i.test(file.name)) {
    throw new Error("Elige un archivo de imagen.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Elige una foto de hasta 20 MB.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    if (file.size <= 3 * 1024 * 1024) return file;
    throw new Error("Tu navegador no puede preparar esta foto. Prueba con un archivo JPEG o PNG.");
  }

  try {
    const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo preparar la foto. Prueba con otra imagen.");
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const optimized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    if (!optimized) throw new Error("No se pudo preparar la foto. Prueba con otra imagen.");
    return optimized;
  } finally {
    bitmap.close();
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

function PieceEditor({ selection, onSaved, onDeleted, onUnauthorized, onPhotoLoaded }: {
  selection: Selection;
  onSaved: (piece: Piece) => void;
  onDeleted: (id: string) => void;
  onUnauthorized: () => void;
  onPhotoLoaded: (url: string, source: HTMLImageElement) => void;
}) {
  const [draft, setDraft] = useState<{ file: Blob; url: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [working, setWorking] = useState<"photo" | "save" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const { slot, piece } = selection;
  const image = draft?.url || (!removePhoto && piece?.hasPhoto ? photoUrl(piece) : "");
  const isGift = slot.kind === "gift";
  const editorActive = useRef(false);

  useEffect(() => {
    editorActive.current = true;
    return () => { editorActive.current = false; };
  }, []);

  useEffect(() => {
    if (draft) return () => URL.revokeObjectURL(draft.url);
  }, [draft]);

  async function selectPhoto(file?: File) {
    if (!file) return;
    setError("");
    setWorking("photo");
    try {
      const prepared = await preparePhoto(file);
      if (!editorActive.current) return;
      setDraft({ file: prepared, url: URL.createObjectURL(prepared) });
      setRemovePhoto(false);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setWorking(null);
    }
  }

  async function save() {
    const data = new FormData();
    if (draft) {
      data.append("photo", draft.file, draft.file instanceof File ? draft.file.name : "recuerdo.webp");
    }
    setWorking("save");
    setError("");
    try {
      const body = await requestJson<{ piece: Piece }>(`/api/pieces/${slot.id}`, { method: "PUT", body: data });
      onSaved(body.piece);
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) onUnauthorized();
      else setError(errorMessage(error));
    } finally {
      setWorking(null);
    }
  }

  async function remove() {
    setWorking("delete");
    setError("");
    try {
      await requestJson(`/api/pieces/${slot.id}`, { method: "DELETE" });
      onDeleted(slot.id);
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) onUnauthorized();
      else setError(errorMessage(error));
    } finally {
      setWorking(null);
    }
  }

  return <>
    <div className="editor-heading">
      <span className="panel-kicker">{isGift ? "Al pie del árbol" : "Entre las ramas"}</span>
      <h2>{slot.label}</h2>
    </div>
    <div className="photo-preview" data-kind={slot.kind} style={{ "--piece-color": slot.color } as React.CSSProperties}>
      {image ? <Image src={image} alt={`Foto de ${slot.label.toLowerCase()}`} fill
        sizes="(max-width: 820px) 85vw, 340px" loading="eager" unoptimized
        onLoad={(event) => {
          if (slot.kind === "ornament" && piece?.hasPhoto && image === photoUrl(piece)) {
            onPhotoLoaded(image, event.currentTarget);
          }
        }} /> :
        <span className="photo-placeholder">
          <span className={isGift ? "gift-icon" : "ornament-icon"} aria-hidden="true" />
          {piece ? "Espacio para una foto" : "Agrega una foto si quieres"}
        </span>}
    </div>
    <div className="photo-actions">
      <label className="button outline-button file-button">
        <Images size={16} aria-hidden="true" />
        Elegir foto
        <input type="file" accept="image/*,.heic,.heif" disabled={working !== null}
          onChange={(event) => {
            void selectPhoto(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }} />
      </label>
      <label className="button outline-button file-button">
        <Camera size={16} aria-hidden="true" />
        Tomar foto
        <input type="file" accept="image/*" capture="environment" disabled={working !== null}
          onChange={(event) => {
            void selectPhoto(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }} />
      </label>
    </div>
    {image && <button className="text-button remove-photo" type="button" onClick={() => {
      if (draft) setDraft(null);
      else setRemovePhoto(true);
    }} disabled={working !== null}>{draft ? "Quitar foto seleccionada" : "Quitar foto"}</button>}
    {removePhoto && !draft && <button className="text-button remove-photo" type="button"
      onClick={() => setRemovePhoto(false)} disabled={working !== null}>Restaurar foto</button>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button type="button" className="button primary-button save-button" onClick={() => void save()}
      disabled={working !== null || (!!piece && !draft && !removePhoto)}>
      {working === "photo" ? "Preparando foto…" : working === "save" ? "Guardando…" :
        piece ? "Guardar cambios" : isGift ? "Colocar regalo" : "Colgar adorno"}
    </button>
    {piece && (confirmDelete ?
      <div className="confirm-delete" role="group" aria-label="Confirmar eliminación">
        <p>¿Quitar {isGift ? "este regalo" : "este adorno"} del árbol{piece.hasPhoto ? " junto con su foto" : ""}?</p>
        <button type="button" className="text-button" onClick={() => setConfirmDelete(false)}>Cancelar</button>
        <button type="button" className="text-button delete-button" onClick={() => void remove()} disabled={working !== null}>
          {working === "delete" ? "Quitando…" : "Sí, quitar"}
        </button>
      </div> : <button type="button" className="text-button delete-button delete-trigger"
        onClick={() => setConfirmDelete(true)} disabled={working !== null}>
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
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);
  const [scenePhoto, setScenePhoto] = useState<{ url: string; source: HTMLImageElement } | null>(null);
  const currentSlot = slots.find((slot) => slot.id === selected) ?? slots[0];
  const currentPiece = pieces.find((piece) => piece.id === currentSlot.id);

  const clearSession = useCallback(() => {
    setSession("locked");
    setPieces([]);
    setLoaded(false);
    setStatus("");
    setScenePhoto(null);
  }, []);

  const loadPieces = useCallback(async () => {
    setError("");
    try {
      const body = await requestJson<{ pieces: Piece[] }>("/api/pieces");
      setPieces(body.pieces);
      setLoaded(true);
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) clearSession();
      setError(errorMessage(error));
    }
  }, [clearSession]);

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ authenticated: boolean }>("/api/session", { signal: controller.signal })
      .then((body) => {
        setSession(body.authenticated ? "open" : "locked");
        if (body.authenticated) void loadPieces();
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setSession("locked");
        setError(errorMessage(error));
      });
    return () => controller.abort();
  }, [loadPieces]);

  async function unlock(password: string) {
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      setSession("open");
      await loadPieces();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function lock() {
    setBusy(true);
    setError("");
    try {
      await requestJson("/api/session", { method: "DELETE" });
      clearSession();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function select(slot: Slot) {
    setSelected(slot.id);
    setKind(slot.kind);
    setStatus("");
    if (slot.id !== selected) setScenePhoto(null);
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
  const open = session === "open";

  return <main className={open ? "experience is-open" : "experience is-locked"}>
    <header className="masthead">
      <a href="https://modlovelace.com" className="home-link"><span aria-hidden="true">✧</span> ModLovelace</a>
      {open && <button type="button" className="button outline-button lock-button" onClick={() => void lock()}
        disabled={busy}>{busy ? "Cerrando…" : "Cerrar sesión"}</button>}
    </header>

    <div className="tree-layout">
      {!open && <AccessForm onUnlock={(password) => void unlock(password)} busy={busy}
        error={error} checking={session === "checking"} />}
      <section className="stage" aria-label="Árbol de Navidad en tres dimensiones">
        <div className="stage-backdrop" aria-hidden="true" />
        {open && <div className="stage-heading"><h1>El árbol de <em>Navidad.</em></h1></div>}
        {!sceneUnavailable ?
          <Scene interactive={open && loaded} pieces={pieces} selected={selected}
            selectedPhoto={currentPiece?.hasPhoto && scenePhoto?.url === photoUrl(currentPiece) ? scenePhoto.source : undefined}
            onSelect={(id) => {
              const slot = slots.find((item) => item.id === id);
              if (slot) select(slot);
            }}
            onReady={handleSceneReady} onUnavailable={handleSceneUnavailable} /> : <SceneFallback />}
        {open && sceneReady && !sceneUnavailable &&
          <p className="stage-hint">Arrastra para girar · Acerca para ver los detalles</p>}
      </section>

      {open && <aside className="editor" aria-label="Decoración del árbol">
        {error && <p className="form-error" role="alert">{error}</p>}
        {!loaded ? (
          <div className="editor-heading">
            <h2>{error ? "No pudimos cargar el árbol" : "Cargando tus recuerdos…"}</h2>
            {error && <button type="button" className="button outline-button" onClick={() => void loadPieces()}>Reintentar</button>}
          </div>
        ) : <>
          <div className="piece-types" role="group" aria-label="Tipo de pieza">
            <button type="button" className="button" aria-pressed={kind === "ornament"}
              onClick={() => { if (kind !== "ornament") chooseKind("ornament"); }}>Adornos</button>
            <button type="button" className="button" aria-pressed={kind === "gift"}
              onClick={() => { if (kind !== "gift") chooseKind("gift"); }}>Regalos</button>
          </div>
          <label className="position-label" htmlFor="tree-slot">Ubicación</label>
          <select id="tree-slot" value={currentSlot.id} onChange={(event) => {
            const slot = slots.find((candidate) => candidate.id === event.currentTarget.value);
            if (slot) select(slot);
          }}>
            {slots.filter((slot) => slot.kind === kind).map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}{pieces.some((piece) => piece.id === slot.id) ? " · colocado" : ""}
              </option>
            ))}
          </select>
          <PieceEditor key={`${currentSlot.id}:${currentPiece?.revision ?? "new"}`}
            selection={{ slot: currentSlot, piece: currentPiece }} onSaved={saved}
            onDeleted={deleted} onUnauthorized={clearSession}
            onPhotoLoaded={(url, source) => setScenePhoto({ url, source })} />
          <p className="editor-status" role="status">{status}</p>
        </>}
      </aside>}
    </div>
  </main>;
}
