// Дуговой индикатор "уровня освоения" карточки — визуально как манометр.
// value: 0..1 (0 — не изучена, 1 — интервал уже большой, карточка "усвоена")
export default function Gauge({ value = 0, size = 34 }) {
  const clamped = Math.max(0, Math.min(1, value));
  const startAngle = -220; // градусы, старт дуги (как у стрелочного прибора)
  const sweep = 260; // общий угол дуги
  const angle = startAngle + sweep * clamped;

  const r = size / 2 - 4;
  const cx = size / 2;
  const cy = size / 2;

  const toXY = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  const describeArc = (fromDeg, toDeg) => {
    const [x1, y1] = toXY(fromDeg);
    const [x2, y2] = toXY(toDeg);
    const largeArc = toDeg - fromDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
  };

  const color = clamped > 0.66 ? 'var(--teal-bright)' : clamped > 0.2 ? 'var(--brass-bright)' : 'var(--text-muted)';

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="gauge" aria-hidden="true">
      <path
        d={describeArc(startAngle, startAngle + sweep)}
        fill="none"
        stroke="var(--line)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {clamped > 0 && (
        <path
          d={describeArc(startAngle, angle)}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
      <circle cx={cx} cy={cy} r="1.5" fill={color} />
    </svg>
  );
}
