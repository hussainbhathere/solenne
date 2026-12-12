import { BALCONY_DEPTH, type Unit } from "@/lib/data";

/** Dimensioned floor plan, drawn from the same room data as the 3D floor. */
export default function Plan({ unit }: { unit: Unit }) {
  const { width, depth, rooms, balconies } = unit.type;
  const mx = (x: number, w: number) => (unit.mirror ? width - x - w : x);
  return (
    <svg className="plan" viewBox={`-0.6 -1 ${width + 1.2} ${depth + BALCONY_DEPTH + 1.8}`} role="img" aria-label={`Floor plan of apartment ${unit.number}`}>
      <text className="dim" x={width / 2} y={-0.4}>{width} m</text>
      <g transform={`translate(0 ${BALCONY_DEPTH})`}>
        {balconies.map((b, i) => (
          <g key={i}>
            <rect className="balcony" x={mx(b.x, b.w)} y={-BALCONY_DEPTH} width={b.w} height={BALCONY_DEPTH} />
            <text className="dim" x={mx(b.x, b.w) + b.w / 2} y={-BALCONY_DEPTH / 2}>Balcony</text>
          </g>
        ))}
        {rooms.map((r) => {
          const cx = mx(r.x, r.w) + r.w / 2, cy = r.y + r.d / 2;
          const narrow = r.w < 3;
          return (
            <g key={r.name}>
              <rect className={`room ${r.kind}`} x={mx(r.x, r.w)} y={r.y} width={r.w} height={r.d} />
              <g transform={`rotate(${narrow ? -90 : 0} ${cx} ${cy})`}>
                <text x={cx} y={cy - 0.2}>{r.name}</text>
                <text className="dim" x={cx} y={cy + 0.32}>{r.w.toFixed(1)} × {r.d.toFixed(1)} m</text>
              </g>
            </g>
          );
        })}
        <rect className="outer" x={0} y={0} width={width} height={depth} />
        <text className="dim" x={width / 2} y={depth + 0.55}>Entry from corridor. Depth {depth} m.</text>
      </g>
    </svg>
  );
}
