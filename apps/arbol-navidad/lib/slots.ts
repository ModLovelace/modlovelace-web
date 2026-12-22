type Slot = {
  id: string;
  kind: "ornament" | "gift";
  label: string;
  position: [number, number, number];
  color: string;
};

const ornamentColors = ["#c4484f", "#dbad64", "#7fbdab", "#b66b89", "#b3d3ed"];
const ornamentLevels = [
  { height: 1.32, radius: 1.66, count: 7, angle: 0.12 },
  { height: 2.12, radius: 1.43, count: 6, angle: 0.49 },
  { height: 2.89, radius: 1.06, count: 5, angle: 0.2 },
  { height: 3.65, radius: 0.73, count: 4, angle: 0.56 },
  { height: 4.23, radius: 0.43, count: 3, angle: 0.05 },
];

const ornamentPoints = ornamentLevels.flatMap(({ height, radius, count, angle }, level) =>
  Array.from({ length: count }, (_, index) => {
    const azimuth = angle + (index * 2 * Math.PI) / count;
    return {
      id: `adorno-${level + 1}-${index + 1}`,
      position: [
        Math.cos(azimuth) * radius,
        height,
        Math.sin(azimuth) * radius,
      ] as [number, number, number],
      color: ornamentColors[(index + level * 2) % ornamentColors.length],
    };
  }),
);
const ornaments: Slot[] = ornamentPoints.map((point, index) => ({
  ...point,
  kind: "ornament",
  label: `Adorno ${index + 1}`,
}));

const gifts: Slot[] = [
  { id: "regalo-1", kind: "gift", label: "Regalo 1", position: [-1.28, 0.28, 1.47], color: "#ad4149" },
  { id: "regalo-2", kind: "gift", label: "Regalo 2", position: [0.36, 0.28, 1.81], color: "#658f78" },
  { id: "regalo-3", kind: "gift", label: "Regalo 3", position: [1.59, 0.28, 1.05], color: "#986650" },
  { id: "regalo-4", kind: "gift", label: "Regalo 4", position: [-1.74, 0.28, -0.61], color: "#547b86" },
  { id: "regalo-5", kind: "gift", label: "Regalo 5", position: [1.32, 0.28, -1.27], color: "#9a704c" },
];

export const slots = [...ornaments, ...gifts];

export function isSlotId(id: string): boolean {
  return slots.some((slot) => slot.id === id);
}
