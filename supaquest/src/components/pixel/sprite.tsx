/**
 * Pixel-art sprites drawn from string grids. Each character is one pixel.
 * Palette follows the Supabase-inspired tokens in globals.css.
 */
const PALETTE: Record<string, string> = {
  g: "#3ecf8e", // primary
  G: "#24b47e", // primary-deep
  h: "#8af0c0", // primary highlight
  d: "#0c0c0c", // shadow
  k: "#2a2a2a", // panel
  m: "#4a4a4a", // plank
  l: "#ededed", // light
  r: "#f87171", // heart
  R: "#c94a4a", // heart shade
  y: "#fbbf24", // lock
  b: "#60a5fa", // player 2
  B: "#3b7fd1", // player 2 shade
};

export type SpriteName = keyof typeof SPRITES;

export const SPRITES = {
  heart: [
    ".rr...rr.",
    "rlrr.rrrR",
    "rrrrrrrrR",
    "rrrrrrrrR",
    ".rrrrrrR.",
    "..rrrrR..",
    "...rrR...",
    "....R....",
  ],
  heartEmpty: [
    ".mm...mm.",
    "m..m.m..m",
    "m...m...m",
    "m.......m",
    ".m.....m.",
    "..m...m..",
    "...m.m...",
    "....m....",
  ],
  database: [
    "..gggggg..",
    ".hhhhhhhg.",
    ".GGGGGGGG.",
    ".gggggggg.",
    ".gddddddg.",
    ".gggggggg.",
    ".GGGGGGGG.",
    ".gggggggg.",
    ".gddddddg.",
    ".gggggggg.",
    "..GGGGGG..",
  ],
  key: [
    ".gggg.......",
    "gh..gg......",
    "g....ggggggg",
    "g....gGGGgGg",
    "gg..gg...g.g",
    ".gggg.......",
  ],
  shield: [
    "gggggggggg",
    "ghhhhhhhhg",
    "gGGGGGGlGg",
    "gGGGGGllGg",
    "gGlGGllGGg",
    "gGllllGGGg",
    "gGGllGGGGg",
    ".gGGGGGGg.",
    "..gGGGGg..",
    "...gGGg...",
    "....gg....",
  ],
  bolt: [
    "....ggg.",
    "...ghg..",
    "..ghg...",
    ".ggg....",
    "gggggggg",
    "....gGg.",
    "...gGg..",
    "..gGg...",
    ".gG.....",
    "g.......",
  ],
  hook: [
    "....gggg..",
    "...gh..gg.",
    "...gg..gg.",
    "....gggg..",
    ".....gg...",
    ".....gg...",
    "gg...gg...",
    "gg...gG...",
    "ggg.ggG...",
    ".ggggG....",
    "..GGG.....",
  ],
  doorClosed: [
    "...gggggg...",
    ".gghhhhhhgg.",
    ".gkkkkkkkkg.",
    "gkkmkkkkmkkg",
    "gkkmkkkkmkkg",
    "gkkmkkkkmkkg",
    "gkkmkyykmkkg",
    "gkkmkyykmkkg",
    "gkkmkkkkmkkg",
    "gkkmkkkkmkkg",
    "gkkmkkkkmkkg",
    "gkkmkkkkmkkg",
    "gkkkkkkkkkkg",
    "gggggggggggg",
  ],
  doorOpen: [
    "...gggggg...",
    ".gghhhhhhgg.",
    ".gmdddddddg.",
    "gmmddddhdddg",
    "gmmdddhhdddg",
    "gmmddhhhhddg",
    "gmmdddhhdddg",
    "gmmdddhhdddg",
    "gmmddhhhhddg",
    "gmmdhhhhhhdg",
    "gmmhhhhhhhhg",
    "gmmhhhhhhhhg",
    "gmhhhhhhhhhg",
    "gggggggggggg",
  ],
  player: [
    "..pppp..",
    ".pppppp.",
    ".pdppdp.",
    ".pppppp.",
    "..pPPp..",
    ".pppppp.",
    "pPppppPp",
    "pp.pp.pp",
  ],
  plus: ["..ll..", "..ll..", "llllll", "llllll", "..ll..", "..ll.."],
} satisfies Record<string, string[]>;

export const LEVEL_SPRITES: Record<string, SpriteName> = {
  database: "database",
  auth: "key",
  rls: "shield",
  realtime: "bolt",
  webhooks: "hook",
};

type Props = {
  name: SpriteName;
  /** Size of one pixel in CSS px. */
  scale?: number;
  /** Replace palette letters, e.g. { p: "#60a5fa", P: "#3b7fd1" } for the player sprite. */
  colors?: Record<string, string>;
  label?: string;
  className?: string;
};

export function Sprite({ name, scale = 4, colors, label, className }: Props) {
  const rows = SPRITES[name];
  const width = Math.max(...rows.map((r) => r.length));
  const palette: Record<string, string> = { ...PALETTE, p: PALETTE.g, P: PALETTE.G, ...colors };
  const rects: React.ReactNode[] = [];

  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let run = 1;
      while (row[x + run] === ch) run++;
      if (ch !== "." && palette[ch]) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={run} height={1} fill={palette[ch]} />);
      }
      x += run;
    }
  });

  return (
    <svg
      width={width * scale}
      height={rows.length * scale}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects}
    </svg>
  );
}
