import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { AFFILIATE_CHART_DATA } from '../data/studioData';

interface AffiliateChartProps {
  isDark: boolean;
  onOpenHub: () => void;
  onNotify: (msg: string) => void;
}

type SeriesKey = 'clicks' | 'signups' | 'subscriptions' | 'earned';

const SERIES_META: { key: SeriesKey; label: string; color: string; pillClass: string }[] = [
  { key: 'clicks', label: 'Clicks', color: '#60a5fa', pillClass: 'border-blue-500/30 bg-blue-500/15 text-blue-600 dark:text-blue-300' },
  { key: 'signups', label: 'Signups', color: '#34d399', pillClass: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' },
  { key: 'subscriptions', label: 'Subscriptions', color: '#fbbf24', pillClass: 'border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300' },
  { key: 'earned', label: 'Earned', color: '#fb7185', pillClass: 'border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-300' },
];

export const AffiliateChart: React.FC<AffiliateChartProps> = ({ isDark, onOpenHub, onNotify }) => {
  const [demoData, setDemoData] = useState(true);
  const [range, setRange] = useState<7 | 30 | 90>(7);
  const [copied, setCopied] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activeSeries, setActiveSeries] = useState<Record<SeriesKey, boolean>>({
    clicks: true,
    signups: true,
    subscriptions: true,
    earned: true,
  });

  const referralUrl = 'https://aff.tubeflow.io/ref-pk82m';

  const data = useMemo(() => {
    const raw = AFFILIATE_CHART_DATA[range];
    if (demoData) return raw;
    return {
      dates: raw.dates,
      clicks: raw.dates.map(() => 0),
      signups: raw.dates.map(() => 0),
      subscriptions: raw.dates.map(() => 0),
      earned: raw.dates.map(() => 0),
    };
  }, [range, demoData]);

  const totals = useMemo(() => {
    if (!demoData) return { clicks: 0, signups: 0, subscriptions: 0, earned: 0 };
    if (range === 7) {
      return {
        clicks: data.clicks.reduce((a, b) => a + b, 0),
        signups: data.signups.reduce((a, b) => a + b, 0),
        subscriptions: data.subscriptions.reduce((a, b) => a + b, 0),
        earned: data.earned.reduce((a, b) => a + b, 0),
      };
    }
    const last = data.dates.length - 1;
    return {
      clicks: data.clicks[last],
      signups: data.signups[last],
      subscriptions: data.subscriptions[last],
      earned: data.earned[last],
    };
  }, [data, demoData, range]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralUrl).catch(() => {});
    setCopied(true);
    onNotify('Referral link copied to clipboard!');
    setTimeout(() => setCopied(false), 1800);
  };

  // SVG chart geometry
  const W = 920;
  const H = 260;
  const padL = 44;
  const padR = 36;
  const padT = 22;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allActiveVals = [
    ...(activeSeries.clicks ? data.clicks : []),
    ...(activeSeries.signups ? data.signups : []),
    ...(activeSeries.subscriptions ? data.subscriptions : []),
    ...(activeSeries.earned ? data.earned : []),
  ];
  const maxVal = Math.max(10, ...allActiveVals) * 1.15;

  const xAt = (i: number) => padL + (i / (data.dates.length - 1)) * innerW;
  const yAt = (v: number) => padT + innerH - (v / maxVal) * innerH;

  const buildSmoothPath = (vals: number[]) => {
    const pts = vals.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
    let line = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const xc = (pts[i].x + pts[i + 1].x) / 2;
      const yc = (pts[i].y + pts[i + 1].y) / 2;
      line += ` Q ${pts[i].x} ${pts[i].y}, ${xc} ${yc}`;
    }
    const last = pts[pts.length - 1];
    line += ` T ${last.x} ${last.y}`;
    const area = `${line} L ${last.x} ${padT + innerH} L ${pts[0].x} ${padT + innerH} Z`;
    return { line, area, pts };
  };

  const gridStroke = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  const axisLabelColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <section className="mb-12">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="h-9 w-1 rounded-full bg-gradient-to-b from-emerald-400 to-cyan-500" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Earn Money
              </h2>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Up to 20% Commission
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Share your referral link or coupon codes and earn passive income on every paid subscription.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none dark:text-slate-400">
            <input
              type="checkbox"
              className="sr-only"
              checked={demoData}
              onChange={(e) => {
                setDemoData(e.target.checked);
                onNotify(e.target.checked ? 'Showing sample affiliate analytics' : 'Showing $0.00 fresh account view');
              }}
            />
            <span
              className={`relative h-5 w-9 rounded-full border transition-colors ${
                demoData
                  ? 'border-indigo-500 bg-indigo-500'
                  : 'border-slate-400/40 bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                  demoData ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </span>
            <span>Sample Data</span>
          </label>

          <button
            type="button"
            onClick={onOpenHub}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#062592] via-blue-700 to-[#dc0e28] px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <span>Open Affiliate Hub</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Top Row: Referral Link + 3 KPI Cards */}
      <div className="mb-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-[2.1fr_1fr_1fr_1fr]">
        <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <span className="mb-2.5 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Your Referral Link
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={referralUrl}
              className="min-w-0 flex-1 rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2.5 font-mono text-xs text-slate-800 outline-none dark:border-slate-400/15 dark:bg-[#090d19] dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#062592] to-[#dc0e28] px-3.5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <span className="mb-2 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">Available</span>
          <div className="font-display text-2xl font-extrabold text-emerald-500 dark:text-emerald-400">
            ${totals.earned.toFixed(2)}
          </div>
          <span className="mt-1 block text-xs text-slate-500">Ready to withdraw</span>
        </div>

        <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <span className="mb-2 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Total Earned
          </span>
          <div className="font-display text-2xl font-extrabold text-rose-500 dark:text-rose-400">
            ${(totals.earned * 2.6).toFixed(2)}
          </div>
          <span className="mt-1 block text-xs text-slate-500">Lifetime commission</span>
        </div>

        <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
          <span className="mb-2 block text-[11px] font-bold tracking-wider text-slate-500 uppercase">Signups</span>
          <div className="font-display text-2xl font-extrabold text-blue-500 dark:text-blue-400">
            {totals.signups}
          </div>
          <span className="mt-1 block text-xs text-slate-500">Referred creators</span>
        </div>
      </div>

      {/* Interactive SVG Chart Card */}
      <div className="rounded-2xl border border-slate-900/10 bg-white/80 p-5 shadow-sm backdrop-blur-xl dark:border-slate-400/15 dark:bg-[#111829]/70">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {SERIES_META.map((s) => {
              const isOn = activeSeries[s.key];
              const displayVal =
                s.key === 'earned' ? `$${totals.earned.toFixed(2)}` : String(totals[s.key]);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveSeries((prev) => ({ ...prev, [s.key]: !prev[s.key] }))}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    isOn
                      ? s.pillClass
                      : 'border-slate-400/20 bg-transparent text-slate-500 opacity-50'
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <span>{s.label}:</span>
                  <strong>{displayVal}</strong>
                </button>
              );
            })}
          </div>

          <select
            value={range}
            onChange={(e) => setRange(Number(e.target.value) as 7 | 30 | 90)}
            aria-label="Chart timeframe"
            className="rounded-xl border border-slate-900/10 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 outline-none dark:border-slate-400/15 dark:bg-[#090d19] dark:text-slate-200"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        <div className="relative h-[260px] w-full">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full">
            <defs>
              {SERIES_META.map((s) => (
                <linearGradient key={s.key} id={`react-grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>

            {/* Horizontal Grid Lines */}
            {[0, 1, 2, 3, 4].map((step) => {
              const y = padT + (innerH / 4) * step;
              const val = Math.round(maxVal - (maxVal / 4) * step);
              return (
                <g key={step}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke={gridStroke}
                    strokeDasharray="3 4"
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill={axisLabelColor}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* X-Axis Labels */}
            {data.dates.map((d, i) => (
              <text
                key={d}
                x={xAt(i)}
                y={H - 10}
                textAnchor="middle"
                fontSize="11"
                fill={axisLabelColor}
                fontFamily="JetBrains Mono, monospace"
              >
                {d}
              </text>
            ))}

            {/* Hover Vertical Guide */}
            {hoveredIdx !== null && (
              <line
                x1={xAt(hoveredIdx)}
                y1={padT}
                x2={xAt(hoveredIdx)}
                y2={padT + innerH}
                stroke={isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.18)'}
                strokeDasharray="4 4"
              />
            )}

            {/* Series Curves */}
            {SERIES_META.map((s) => {
              if (!activeSeries[s.key]) return null;
              const { line, area, pts } = buildSmoothPath(data[s.key]);
              return (
                <g key={s.key}>
                  <path d={area} fill={`url(#react-grad-${s.key})`} />
                  <path d={line} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />
                  {pts.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredIdx === idx ? 5 : 3.5}
                      fill={s.color}
                      stroke={isDark ? '#0f172a' : '#ffffff'}
                      strokeWidth="1.8"
                    />
                  ))}
                </g>
              );
            })}

            {/* Interactive Hover Columns */}
            {data.dates.map((_, i) => {
              const colW = innerW / data.dates.length;
              return (
                <rect
                  key={i}
                  x={Math.max(padL, xAt(i) - colW / 2)}
                  y={padT}
                  width={colW}
                  height={innerH}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              );
            })}
          </svg>

          {/* Floating Tooltip */}
          {hoveredIdx !== null && (
            <div
              className="pointer-events-none absolute top-3 z-20 w-44 rounded-xl border border-slate-900/15 bg-white/95 p-3 text-xs shadow-xl backdrop-blur-md dark:border-slate-400/20 dark:bg-[#0f1628]/95"
              style={{
                left: hoveredIdx > 4 ? undefined : `${Math.min(72, (hoveredIdx / (data.dates.length - 1)) * 78 + 6)}%`,
                right: hoveredIdx > 4 ? '4%' : undefined,
              }}
            >
              <div className="mb-1.5 font-mono font-bold text-slate-900 dark:text-white">
                {data.dates[hoveredIdx]}
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-blue-400">● Clicks</span>
                <strong className="text-slate-900 dark:text-white">{data.clicks[hoveredIdx]}</strong>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-emerald-400">● Signups</span>
                <strong className="text-slate-900 dark:text-white">{data.signups[hoveredIdx]}</strong>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-amber-400">● Subscriptions</span>
                <strong className="text-slate-900 dark:text-white">{data.subscriptions[hoveredIdx]}</strong>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-rose-400">● Earned</span>
                <strong className="text-slate-900 dark:text-white">
                  ${data.earned[hoveredIdx].toFixed(2)}
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
