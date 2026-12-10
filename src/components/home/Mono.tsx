/**
 * Monito de las categorías (cabeza con gorra / torso / piernas): solo la silueta con un
 * contorno grueso negro; por dentro se ve el algodón de azúcar sin logos.
 */
const SHAPES = {
  cabeza: {
    viewBox: "60 12 104 76",
    stroke: 8,
    paths: [
      // cabeza (solo la parte que queda debajo de la gorra)
      <circle key="c" cx="100" cy="55" r="22" clipPath="url(#bajo-gorra)" />,
      // copa de la gorra (un poco más ancha que la cabeza)
      <path key="g" d="M72 50 C72 18 128 18 128 50 Z" />,
      // visera: una sola línea que sale hacia la derecha
      <line key="v" x1="72" y1="50" x2="154" y2="50" strokeLinecap="round" />,
    ],
  },
  torso: {
    viewBox: "26 80 148 134",
    stroke: 9.5,
    paths: [
      // hombros, brazos y torso hasta la cintura
      <path key="b" d="M60 90 H140 Q162 90 162 112 V194 Q162 204 152 204 Q142 204 142 194 V126 A7 7 0 0 0 128 126 V198 H72 V126 A7 7 0 0 0 58 126 V194 Q58 204 48 204 Q38 204 38 194 V112 Q38 90 60 90 Z" />,
    ],
  },
  piernas: {
    viewBox: "26 186 148 148",
    stroke: 8,
    paths: [
      <path key="p" d="M61 196 H139 L158 312 Q160 324 148 324 H134 Q124 324 122 314 L103 236 Q100 228 97 236 L78 314 Q76 324 66 324 H52 Q40 324 42 312 Z" />,
    ],
  },
};

export default function Mono({ kind, section, className = "" }: { kind: "cabeza" | "torso" | "piernas"; section: string; className?: string }) {
  const men = section === "men";
  const shape = SHAPES[kind];
  const [x, y, w, h] = shape.viewBox.split(" ").map(Number);
  const id = `algodon-${kind}-${section}`;
  return (
    <svg viewBox={shape.viewBox} className={className} aria-hidden>
      <defs>
        <clipPath id="bajo-gorra">
          <rect x="0" y="50" width="200" height="300" />
        </clipPath>
        <pattern id={id} patternUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
          <image href={men ? "/textures/algodon-azul.jpg" : "/textures/algodon-rosa.jpg"} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
        </pattern>
      </defs>
      <g fill={`url(#${id})`} stroke="#000" strokeWidth={shape.stroke} strokeLinejoin="round">
        {shape.paths}
      </g>
    </svg>
  );
}
