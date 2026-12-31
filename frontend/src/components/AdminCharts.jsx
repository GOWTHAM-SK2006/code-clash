import React, { useMemo, useState } from 'react';

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function ActivitySplineChart({ data = [], unitLabel = 'Users', accent = '#FF7900' }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const width = 760;
  const height = 248;
  const padL = 50;
  const padR = 24;
  const padT = 38;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const { maxVal, yTicks, points, linePath, areaPath, labelStride } = useMemo(() => {
    const vals = data.map((d) => Number(d.count || 0));
    const rawMax = Math.max(0, ...vals);
    const niceMax =
      rawMax === 0
        ? 4
        : rawMax <= 5
        ? 5
        : rawMax <= 10
        ? 10
        : Math.ceil((rawMax * 1.15) / Math.pow(10, Math.max(0, Math.floor(Math.log10(rawMax)) - 1))) *
          Math.pow(10, Math.max(0, Math.floor(Math.log10(rawMax)) - 1));
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));

    const pts = data.map((d, i) => {
      const ratioX = data.length <= 1 ? 0.5 : i / (data.length - 1);
      const val = Number(d.count || 0);
      const x = padL + ratioX * plotW;
      const y = padT + plotH - (val / niceMax) * plotH;
      return { x, y, val, label: d.label || d.day || '' };
    });

    const lp = buildSmoothPath(pts);
    const ap =
      pts.length > 0
        ? `${lp} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

    const stride = data.length <= 10 ? 1 : data.length <= 20 ? 2 : data.length <= 45 ? 5 : 10;
    return { maxVal: niceMax, yTicks: ticks, points: pts, linePath: lp, areaPath: ap, labelStride: stride };
  }, [data, plotW, plotH]);

  if (!data.length) {
    return (
      <div className="cc-adm-empty-chart">
        <span>No activity data recorded for this range yet.</span>
      </div>
    );
  }

  const activeIdx = hoverIdx !== null && points[hoverIdx] ? hoverIdx : points.length - 1;
  const activePt = points[activeIdx];
  const gradId = `ccAdmArea-${unitLabel.replace(/\s+/g, '')}`;

  const tooltipW = 114;
  const tipX = Math.max(padL, Math.min(width - padR - tooltipW, activePt.x - tooltipW / 2));
  const tipY = Math.max(4, activePt.y - 36);

  return (
    <div className="cc-adm-chart-wrap" onMouseLeave={() => setHoverIdx(null)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="cc-adm-chart-svg" role="img" aria-label={`${unitLabel} activity chart`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((t, idx) => {
          const y = padT + plotH - (t / maxVal) * plotH;
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} className="cc-adm-grid-line" />
              <text x={padL - 10} y={y + 4} textAnchor="end" className="cc-adm-axis-lbl">
                {t.toLocaleString()}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && <path d={linePath} fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />}

        {activePt && (
          <line
            x1={activePt.x}
            y1={activePt.y}
            x2={activePt.x}
            y2={padT + plotH}
            stroke={accent}
            strokeOpacity="0.32"
            strokeDasharray="4 4"
          />
        )}

        {points.map((pt, i) => {
          const isActive = i === activeIdx;
          const showLabel = i % labelStride === 0 || i === points.length - 1;
          return (
            <g key={i}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 6 : 4}
                fill={isActive ? accent : '#ffffff'}
                stroke={accent}
                strokeWidth="2.4"
                className="cc-adm-chart-dot"
              />
              {showLabel && (
                <text x={pt.x} y={height - 10} textAnchor="middle" className="cc-adm-axis-lbl">
                  {pt.label}
                </text>
              )}
              <rect
                x={pt.x - Math.max(12, plotW / Math.max(2, points.length * 2))}
                y={padT}
                width={Math.max(24, plotW / Math.max(1, points.length))}
                height={plotH}
                fill="transparent"
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
              />
            </g>
          );
        })}

        {activePt && (
          <g transform={`translate(${tipX}, ${tipY})`} pointerEvents="none">
            <rect width={tooltipW} height="26" rx="8" fill={accent} />
            <text x={tooltipW / 2} y="17" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="700">
              {activePt.val.toLocaleString()} {unitLabel}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function RoleDonutChart({ slices = [], total = 0 }) {
  const [hoveredKey, setHoveredKey] = useState(null);
  const size = 168;
  const r = 64;
  const stroke = 22;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;

  const computed = useMemo(() => {
    const safeTotal = total > 0 ? total : slices.reduce((acc, s) => acc + Number(s.count || 0), 0);
    let offset = 0;
    return slices.map((s) => {
      const val = Number(s.count || 0);
      const frac = safeTotal > 0 ? val / safeTotal : 0;
      const len = frac * circ;
      const item = {
        ...s,
        len,
        offset,
      };
      offset += len;
      return item;
    });
  }, [slices, total, circ]);

  const active = computed.find((s) => s.key === hoveredKey);

  return (
    <div className="cc-adm-donut-layout">
      <div className="cc-adm-donut-box">
        <svg viewBox={`0 0 ${size} ${size}`} className="cc-adm-donut-svg" role="img" aria-label="Users by role distribution">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(148, 163, 184, 0.2)" strokeWidth={stroke} />
          {computed.map((s) =>
            s.len > 0 ? (
              <circle
                key={s.key}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={hoveredKey === s.key ? stroke + 3 : stroke}
                strokeDasharray={`${Math.max(2, s.len)} ${circ}`}
                strokeDashoffset={-s.offset}
                transform={`rotate(-90 ${cx} ${cy})`}
                className="cc-adm-donut-seg"
                onMouseEnter={() => setHoveredKey(s.key)}
                onMouseLeave={() => setHoveredKey(null)}
              />
            ) : null
          )}
        </svg>
        <div className="cc-adm-donut-center">
          <strong>{active ? Number(active.count || 0).toLocaleString() : Number(total || 0).toLocaleString()}</strong>
          <span>{active ? active.label.split(' ')[0] : 'Total Users'}</span>
        </div>
      </div>

      <ul className="cc-adm-role-legend">
        {computed.map((s) => (
          <li
            key={s.key}
            className={hoveredKey === s.key ? 'is-active' : ''}
            onMouseEnter={() => setHoveredKey(s.key)}
            onMouseLeave={() => setHoveredKey(null)}
          >
            <span className="cc-adm-role-name">
              <i style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </span>
            <span className="cc-adm-role-val">
              <strong>{Number(s.count || 0).toLocaleString()}</strong>
              <small>({Number(s.percentage || 0).toFixed(1)}%)</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

