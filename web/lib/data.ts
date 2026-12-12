// Single source of truth: the 3D floor view, the 2D plan and the 360° tour all read from here.
// Units are metres. Room coordinates are local to an apartment: y = 0 is the outer facade.

export const PROJECT = { name: "Solenne", tagline: "Lakeside homes that open to the evening sky." };

export type Room = { name: string; x: number; y: number; w: number; d: number; kind: "living" | "bed" | "wet" | "kitchen" | "service" };
export type UnitType = {
  label: string; width: number; depth: number; bedrooms: number; bathrooms: number;
  rooms: Room[]; balconies: { x: number; w: number }[];
};

export const BALCONY_DEPTH = 1.8;

const THREE_BED: UnitType = {
  label: "3 Bed Corner", width: 16, depth: 9, bedrooms: 3, bathrooms: 3,
  rooms: [
    { name: "Master bedroom", x: 0, y: 0, w: 4.5, d: 5, kind: "bed" },
    { name: "Living and dining", x: 4.5, y: 0, w: 7, d: 5, kind: "living" },
    { name: "Bedroom 2", x: 11.5, y: 0, w: 4.5, d: 5, kind: "bed" },
    { name: "Ensuite", x: 0, y: 5, w: 2.6, d: 4, kind: "wet" },
    { name: "Bedroom 3", x: 2.6, y: 5, w: 3.8, d: 4, kind: "bed" },
    { name: "Kitchen", x: 6.4, y: 5, w: 3.8, d: 4, kind: "kitchen" },
    { name: "Entry", x: 10.2, y: 5, w: 1.8, d: 4, kind: "service" },
    { name: "Bath 2", x: 12, y: 5, w: 2.2, d: 4, kind: "wet" },
    { name: "Bath 3", x: 14.2, y: 5, w: 1.8, d: 4, kind: "wet" },
  ],
  balconies: [{ x: 0.4, w: 3.7 }, { x: 5, w: 6 }],
};

const TWO_BED: UnitType = {
  label: "2 Bed", width: 12, depth: 9, bedrooms: 2, bathrooms: 2,
  rooms: [
    { name: "Master bedroom", x: 0, y: 0, w: 4, d: 5, kind: "bed" },
    { name: "Living and dining", x: 4, y: 0, w: 4.6, d: 5, kind: "living" },
    { name: "Bedroom 2", x: 8.6, y: 0, w: 3.4, d: 5, kind: "bed" },
    { name: "Ensuite", x: 0, y: 5, w: 2.4, d: 4, kind: "wet" },
    { name: "Kitchen", x: 2.4, y: 5, w: 4.2, d: 4, kind: "kitchen" },
    { name: "Entry", x: 6.6, y: 5, w: 2.8, d: 4, kind: "service" },
    { name: "Bathroom", x: 9.4, y: 5, w: 2.6, d: 4, kind: "wet" },
  ],
  balconies: [{ x: 4.3, w: 4 }],
};

export const PLATE = { width: 28, depth: 21, corridor: 3 };

export type Status = "Available" | "Reserved" | "Sold";
export const STATUS_COLOR: Record<Status, string> = { Available: "#6f9a72", Reserved: "#c69a53", Sold: "#8b8f91" };

export const TOWERS = [
  { id: "A", name: "Aster Tower", levels: 18, position: [-8, 0, -1] as [number, number, number] },
  { id: "B", name: "Briar Tower", levels: 14, position: [8, 0, 3] as [number, number, number] },
];
export type Tower = (typeof TOWERS)[number];

// Each floor: 3 Bed on the west half, 2 Bed on the east half, mirrored so balconies face outward.
const SLOTS = [
  { code: "01", type: THREE_BED, side: "north", offsetX: -14, mirror: false },
  { code: "02", type: TWO_BED, side: "north", offsetX: 2, mirror: true },
  { code: "03", type: THREE_BED, side: "south", offsetX: -14, mirror: false },
  { code: "04", type: TWO_BED, side: "south", offsetX: 2, mirror: true },
] as const;

export type Unit = {
  id: string; number: string; type: UnitType; side: "north" | "south"; offsetX: number; mirror: boolean;
  area: number; balconyArea: number; status: Status;
};

/** Illustrative, stable availability: the same apartment always gets the same status. */
function statusFor(seed: number): Status {
  const n = (seed * 37 + 11) % 10;
  return n < 6 ? "Available" : n < 8 ? "Reserved" : "Sold";
}

export function unitsFor(towerId: string, level: number): Unit[] {
  return SLOTS.map((slot, i) => ({
    id: `${towerId}-${level}-${slot.code}`,
    number: `${towerId}-${level}${slot.code}`,
    type: slot.type,
    side: slot.side,
    offsetX: slot.offsetX,
    mirror: slot.mirror,
    area: Math.round(slot.type.width * slot.type.depth),
    balconyArea: Math.round(slot.type.balconies.reduce((sum, b) => sum + b.w * BALCONY_DEPTH, 0)),
    status: statusFor(level * 4 + i + (towerId === "B" ? 3 : 0)),
  }));
}

export const sqft = (m2: number) => Math.round(m2 * 10.7639).toLocaleString("en-IN");

/** Apartment-local rectangle to floor-plate coordinates (centre + size, origin at plate centre). */
export function toPlate(unit: Unit, r: { x: number; y: number; w: number; d: number }) {
  const x = unit.mirror ? unit.type.width - r.x - r.w : r.x;
  const edge = PLATE.depth / 2;
  const cz = r.y + r.d / 2;
  return { x: unit.offsetX + x + r.w / 2, z: unit.side === "north" ? -edge + cz : edge - cz, w: r.w, d: r.d };
}

export type Lighting = "day" | "sunset" | "night";
export const LIGHTING: Record<Lighting, { sky: string; horizon: string; ground: string; water: string; sun: string; sunPos: [number, number, number]; sunI: number; hemi: number; glow: number }> = {
  day: { sky: "#7fb2d6", horizon: "#cfe3ea", ground: "#6d8466", water: "#3f7f93", sun: "#fff4e0", sunPos: [30, 45, 25], sunI: 2.4, hemi: 1.1, glow: 0 },
  sunset: { sky: "#55557f", horizon: "#e8a27c", ground: "#77805f", water: "#66789a", sun: "#ffb072", sunPos: [-35, 22, 32], sunI: 2.6, hemi: 1.3, glow: 0.7 },
  night: { sky: "#070f1f", horizon: "#1b2b44", ground: "#35493f", water: "#142c45", sun: "#a9c0ee", sunPos: [20, 35, 25], sunI: 0.9, hemi: 0.6, glow: 1.6 },
};
