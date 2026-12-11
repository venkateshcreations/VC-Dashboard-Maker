import React, { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, Target } from 'lucide-react';
import type { AggregationType, DashboardTheme, WidgetConfig } from '@/types';

export interface KpiWidgetProps {
  widget: WidgetConfig;
  rows: Record<string, unknown>[];
  theme: DashboardTheme;
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[$,%\s,]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function aggregate(values: number[], agg: AggregationType): number {
  if (values.length === 0) return 0;
  switch (agg) {
    case 'count':
      return values.length;
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    case 'median': {
      const s = [...values].sort((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 !== 0 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    case 'none':
      return values[0] ?? 0;
    case 'sum':
    default:
      return values.reduce((a, b) => a + b, 0);
  }
}

function formatKpiValue(val: number, fmt?: WidgetConfig['numberFormat']): string {
  if (!Number.isFinite(val)) return '0';
  switch (fmt) {
    case 'currency':
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
        notation: Math.abs(val) >= 1_000_000 ? 'compact' : 'standard',
        maximumFractionDigits: Math.abs(val) >= 100 ? 0 : 2,
      }).format(val);
    case 'percent':
      return `${(Math.abs(val) <= 1 ? val * 100 : val).toFixed(1)}%`;
    case 'compact':
      return new Intl.NumberFormat(undefined, {
        notation: 'compact',
        maximumFractionDigits: 2,
      }).format(val);
    case 'decimal':
      return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    case 'auto':
    default:
      if (Math.abs(val) >= 1_000_000) {
        return new Intl.NumberFormat(undefined, {
          notation: 'compact',
          maximumFractionDigits: 2,
        }).format(val);
      }
      return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 34;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = w / (values.length - 1);

  const points = values.map((v, i) => {
    const x = i * step;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPoints = `0,${h} ${points.join(' ')} ${w},${h}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-28 h-9 overflow-visible shrink-0">
      <polygon points={areaPoints} fill={color} fillOpacity={0.14} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points.join(' ')}
      />
    </svg>
  );
}

export const KpiWidget: React.FC<KpiWidgetProps> = ({ widget, rows, theme }) => {
  const palette = widget.palette && widget.palette.length > 0 ? widget.palette : theme.chartPalette;
  const accent = palette[0] || theme.accentColor;

  const computed = useMemo(() => {
    const sample = rows[0] ?? {};
    const keys = Object.keys(sample);
    const numericKeys = keys.filter((k) => rows.some((r) => toNum(r[k]) !== null));
    const measures =
      widget.measures && widget.measures.length > 0
        ? widget.measures
        : numericKeys.length > 0
          ? [numericKeys[0]]
          : ['Value'];

    const agg = widget.aggregation || 'sum';
    const primaryKey = measures[0];
    const primaryVals = rows
      .map((r) => toNum(r[primaryKey]))
      .filter((n): n is number => n !== null);
    const currentValue = aggregate(primaryVals, agg);

    // Comparison value: explicit targetValue, second measure, or split-period comparison
    let compareValue: number | null = widget.targetValue ?? null;
    let compareLabel = 'Target';

    if (compareValue === null && measures.length > 1) {
      const secVals = rows
        .map((r) => toNum(r[measures[1]]))
        .filter((n): n is number => n !== null);
      compareValue = aggregate(secVals, agg);
      compareLabel = measures[1];
    } else if (compareValue === null && primaryVals.length >= 2) {
      const mid = Math.floor(primaryVals.length / 2);
      const prevSlice = primaryVals.slice(0, mid);
      const currSlice = primaryVals.slice(mid);
      const prevAgg = aggregate(prevSlice, agg);
      const currAgg = aggregate(currSlice, agg);
      compareValue = prevAgg;
      if (widget.type === 'yoy') compareLabel = 'Prior Year';
      else if (widget.type === 'mom') compareLabel = 'Prior Month';
      else compareLabel = 'Prior Period';

      if (widget.type === 'yoy' || widget.type === 'mom' || widget.type === 'period-compare') {
        const delta = currAgg - prevAgg;
        const pct = prevAgg !== 0 ? (delta / Math.abs(prevAgg)) * 100 : 0;
        return {
          measures,
          primaryKey,
          currentValue: currAgg,
          compareValue: prevAgg,
          compareLabel,
          delta,
          pct,
          sparkValues: primaryVals.slice(-24),
          allMeasures: measures.map((m) => ({
            name: m,
            value: aggregate(
              rows.map((r) => toNum(r[m])).filter((n): n is number => n !== null),
              agg
            ),
          })),
        };
      }
    }

    const delta = compareValue !== null ? currentValue - compareValue : 0;
    const pct =
      compareValue !== null && compareValue !== 0
        ? (delta / Math.abs(compareValue)) * 100
        : 0;

    return {
      measures,
      primaryKey,
      currentValue,
      compareValue,
      compareLabel,
      delta,
      pct,
      sparkValues: primaryVals.slice(-24),
      allMeasures: measures.map((m) => ({
        name: m,
        value: aggregate(
          rows.map((r) => toNum(r[m])).filter((n): n is number => n !== null),
          agg
        ),
      })),
    };
  }, [widget, rows]);

  const {
    primaryKey,
    currentValue,
    compareValue,
    compareLabel,
    delta,
    pct,
    sparkValues,
    allMeasures,
  } = computed;

  const isPositive = delta > 0;
  const isNeutral = Math.abs(delta) < 1e-9;
  const badgeColor = isNeutral ? theme.mutedColor : isPositive ? '#10b981' : '#ef4444';

  const DeltaBadge = () =>
    compareValue !== null ? (
      <span
        className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold"
        style={{
          color: badgeColor,
          backgroundColor: `${badgeColor}1f`,
        }}
      >
        {isNeutral ? (
          <Minus className="w-3 h-3" />
        ) : isPositive ? (
          <ArrowUpRight className="w-3.5 h-3.5" />
        ) : (
          <ArrowDownRight className="w-3.5 h-3.5" />
        )}
        {pct >= 0 ? '+' : ''}
        {pct.toFixed(1)}%
      </span>
    ) : null;

  if (widget.type === 'scorecard') {
    return (
      <div className="w-full h-full flex flex-col justify-center gap-2.5 p-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {allMeasures.slice(0, 4).map((m, idx) => (
            <div
              key={m.name}
              className="rounded-lg p-3 border flex flex-col justify-between"
              style={{
                borderColor: theme.widgetBorder,
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
              }}
            >
              <span className="text-xs font-medium truncate" style={{ color: theme.mutedColor }}>
                {m.name}
              </span>
              <span
                className="text-xl font-bold tracking-tight mt-1"
                style={{ color: palette[idx % palette.length] || theme.textColor }}
              >
                {formatKpiValue(m.value, widget.numberFormat)}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (widget.type === 'progress' || widget.type === 'target-actual' || widget.type === 'bullet') {
    const target = compareValue && compareValue > 0 ? compareValue : Math.max(100, currentValue * 1.2);
    const ratio = Math.max(0, Math.min(100, (currentValue / target) * 100));

    return (
      <div className="w-full h-full flex flex-col justify-center gap-3 p-2">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-wider" style={{ color: theme.mutedColor }}>
              {primaryKey}
            </div>
            <div className="text-2xl font-bold tracking-tight mt-0.5" style={{ color: theme.textColor }}>
              {formatKpiValue(currentValue, widget.numberFormat)}
            </div>
          </div>
          <div className="text-right">
            <div className="inline-flex items-center gap-1 text-xs" style={{ color: theme.mutedColor }}>
              <Target className="w-3.5 h-3.5" />
              {compareLabel}: {formatKpiValue(target, widget.numberFormat)}
            </div>
            <div className="text-sm font-semibold mt-0.5" style={{ color: accent }}>
              {ratio.toFixed(1)}%
            </div>
          </div>
        </div>

        {widget.type === 'bullet' ? (
          <div className="relative h-6 rounded-md overflow-hidden" style={{ backgroundColor: `${theme.widgetBorder}` }}>
            <div
              className="absolute inset-y-0 left-0 opacity-25"
              style={{ width: '80%', backgroundColor: theme.mutedColor }}
            />
            <div
              className="absolute inset-y-1.5 left-0 rounded-r transition-all duration-300"
              style={{ width: `${ratio}%`, backgroundColor: accent }}
            />
            <div
              className="absolute inset-y-0.5 w-0.5"
              style={{ left: '85%', backgroundColor: theme.textColor }}
              title={`Target: ${formatKpiValue(target, widget.numberFormat)}`}
            />
          </div>
        ) : (
          <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: theme.widgetBorder }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${ratio}%`, backgroundColor: accent }}
            />
          </div>
        )}

        <div className="flex items-center justify-between text-xs" style={{ color: theme.mutedColor }}>
          <span>0</span>
          <DeltaBadge />
          <span>{formatKpiValue(target, widget.numberFormat)}</span>
        </div>
      </div>
    );
  }

  if (widget.type === 'variance') {
    return (
      <div className="w-full h-full flex flex-col justify-center gap-2 p-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider" style={{ color: theme.mutedColor }}>
            {primaryKey} Variance
          </span>
          <DeltaBadge />
        </div>
        <div className="text-3xl font-bold tracking-tight" style={{ color: badgeColor }}>
          {delta >= 0 ? '+' : ''}
          {formatKpiValue(delta, widget.numberFormat)}
        </div>
        <div className="flex items-center justify-between text-xs pt-1 border-t" style={{ borderColor: theme.widgetBorder, color: theme.mutedColor }}>
          <span>Actual: {formatKpiValue(currentValue, widget.numberFormat)}</span>
          <span>
            {compareLabel}: {formatKpiValue(compareValue ?? 0, widget.numberFormat)}
          </span>
        </div>
      </div>
    );
  }

  // Default: kpi-card, metric-card, yoy, mom, period-compare
  return (
    <div className="w-full h-full flex flex-col justify-between p-2 gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider truncate" style={{ color: theme.mutedColor }}>
          {primaryKey}
        </span>
        <DeltaBadge />
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-3xl font-bold tracking-tight truncate" style={{ color: theme.textColor }}>
            {formatKpiValue(currentValue, widget.numberFormat)}
          </div>
          {compareValue !== null && (
            <div className="text-xs mt-1 truncate" style={{ color: theme.mutedColor }}>
              vs {compareLabel}: {formatKpiValue(compareValue, widget.numberFormat)}
            </div>
          )}
        </div>
        <Sparkline values={sparkValues} color={accent} />
      </div>
    </div>
  );
};
