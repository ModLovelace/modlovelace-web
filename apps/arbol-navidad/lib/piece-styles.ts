export const styleOptions = {
  ornament: [
    { id: "bola", label: "Bola" },
    { id: "estrella", label: "Estrella" },
    { id: "campana", label: "Campana" },
    { id: "copo", label: "Copo de nieve" },
  ],
  gift: [
    { id: "caja", label: "Caja con lazo" },
    { id: "paquete", label: "Paquete alargado" },
    { id: "saco", label: "Saco de regalos" },
  ],
} as const;

type PieceKind = keyof typeof styleOptions;
export type PieceStyle = (typeof styleOptions)[PieceKind][number]["id"];

export function defaultPieceStyle(kind: PieceKind): PieceStyle {
  return styleOptions[kind][0].id;
}

export function isPieceStyle(kind: PieceKind, style: unknown): style is PieceStyle {
  return styleOptions[kind].some((option) => option.id === style);
}
