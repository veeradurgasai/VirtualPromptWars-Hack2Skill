import React from 'react';
import type { AqiCategoryInfo, AqiStandard } from '../types';

interface AqiGaugeProps {
  value: number | null;
  category: AqiCategoryInfo;
  standard: AqiStandard;
}

export const AqiGauge: React.FC<AqiGaugeProps> = ({ value, category, standard }) => {
  const maxScale = standard === 'eu' ? 120 : 350;
  const clamped = value === null ? 0 : Math.max(0, Math.min(maxScale, value));
  const ratio = value === null ? 0 : clamped / maxScale;

  // Semicircle geometry: center (130, 128), radius 96, angles from 180deg (left) to 0deg (right)
  const cx = 130;
  const cy = 128;
  const r = 96;
  const startAngle = Math.PI;
  const endAngle = 0;

  const polarToCartesian = (angleRad: number, radius: number) => ({
    x: cx + radius * Math.cos(angleRad),
    y: cy - radius * Math.sin(angleRad),
  });

  const describeArc = (fromFrac: number, toFrac: number) => {
    const a1 = startAngle - fromFrac * Math.PI;
    const a2 = startAngle - toFrac * Math.PI;
    const p1 = polarToCartesian(a1, r);
    const p2 = polarToCartesian(a2, r);
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  };

  // Segments matching US EPA or EU scale proportionally
  const segments =
    standard === 'eu'
      ? [
          { from: 0, to: 20 / 120, color: '#16A34A' },
          { from: 20 / 120, to: 40 / 120, color: '#65A30D' },
          { from: 40 / 120, to: 60 / 120, color: '#CA8A04' },
          { from: 60 / 120, to: 80 / 120, color: '#EA580C' },
          { from: 80 / 120, to: 100 / 120, color: '#DC2626' },
          { from: 100 / 120, to: 1, color: '#9333EA' },
        ]
      : [
          { from: 0, to: 50 / 350, color: '#16A34A' },
          { from: 50 / 350, to: 100 / 350, color: '#CA8A04' },
          { from: 100 / 350, to: 150 / 350, color: '#EA580C' },
          { from: 150 / 350, to: 200 / 350, color: '#DC2626' },
          { from: 200 / 350, to: 300 / 350, color: '#9333EA' },
          { from: 300 / 350, to: 1, color: '#881337' },
        ];

  const indicatorAngle = startAngle - ratio * (startAngle - endAngle);
  const knobPos = polarToCartesian(indicatorAngle, r);

  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 260 154"
        className="w-full max-w-[260px] h-auto overflow-visible"
        role="img"
        aria-label={
          value !== null
            ? `${standard === 'eu' ? 'European' : 'US'} AQI gauge reading ${value}, ${category.label}`
            : 'AQI gauge reading unavailable'
        }
      >
        {/* Background track */}
        <path
          d={describeArc(0, 1)}
          fill="none"
          stroke="currentColor"
          className="text-[#142B3D]/8 dark:text-white/10"
          strokeWidth={16}
          strokeLinecap="round"
        />

        {/* Calibrated severity segments */}
        {segments.map((seg, i) => (
          <path
            key={i}
            d={describeArc(seg.from, seg.to)}
            fill="none"
            stroke={seg.color}
            strokeWidth={14}
            strokeOpacity={0.28}
          />
        ))}

        {/* Active progress arc */}
        {value !== null && ratio > 0.005 && (
          <path
            d={describeArc(0, ratio)}
            fill="none"
            stroke={category.color}
            strokeWidth={16}
            strokeLinecap="round"
            style={{ transition: 'stroke 200ms ease' }}
          />
        )}

        {/* Indicator knob */}
        {value !== null && (
          <g style={{ transition: 'transform 200ms ease' }}>
            <circle
              cx={knobPos.x}
              cy={knobPos.y}
              r={10}
              fill={category.color}
              stroke="#FFFFFF"
              strokeWidth={3}
            />
          </g>
        )}

        {/* Numeric readout */}
        <text
          x={cx}
          y={94}
          textAnchor="middle"
          className="fill-[#142B3D] dark:fill-[#EDF4FA] font-mono font-bold tabular-nums"
          style={{ fontSize: '44px' }}
        >
          {value !== null ? Math.round(value) : '—'}
        </text>
        <text
          x={cx}
          y={116}
          textAnchor="middle"
          className="fill-[#142B3D]/60 dark:fill-[#EDF4FA]/65 font-sans font-medium"
          style={{ fontSize: '12px' }}
        >
          {standard === 'eu' ? 'European AQI' : 'US EPA AQI'}
        </text>

        {/* Scale anchors */}
        <text
          x={28}
          y={146}
          textAnchor="middle"
          className="fill-[#142B3D]/45 dark:fill-[#EDF4FA]/45 font-mono"
          style={{ fontSize: '10px' }}
        >
          0
        </text>
        <text
          x={232}
          y={146}
          textAnchor="middle"
          className="fill-[#142B3D]/45 dark:fill-[#EDF4FA]/45 font-mono"
          style={{ fontSize: '10px' }}
        >
          {standard === 'eu' ? '120+' : '350+'}
        </text>
      </svg>
    </div>
  );
};
