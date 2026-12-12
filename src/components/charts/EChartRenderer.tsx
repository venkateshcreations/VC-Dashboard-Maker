import React, { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import type { AggregationType, DashboardTheme, WidgetConfig } from '@/types';

export interface EChartRendererProps {
  widget: WidgetConfig;
  rows: Record<string, unknown>[];
  theme: DashboardTheme;
  onDataClick?: (dimensionValue: string) => void;
}

function toNum(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string') {
    const cleaned = v.replace(/[$,%\s,]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  if (typeof v === 'boolean') return v ? 1 : 0;
  return null;
}

function aggregateValues(values: number[], agg: AggregationType): number {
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
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
    case 'none':
      return values[0] ?? 0;
    case 'sum':
    default:
      return values.reduce((a, b) => a + b, 0);
  }
}

function formatNumber(val: number, fmt?: WidgetConfig['numberFormat']): string {
  if (!Number.isFinite(val)) return '0';
  switch (fmt) {
    case 'currency':
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: Math.abs(val) >= 100 ? 0 : 2,
      }).format(val);
    case 'percent':
      return `${(Math.abs(val) <= 1 ? val * 100 : val).toFixed(1)}%`;
    case 'compact':
      return new Intl.NumberFormat(undefined, {
        notation: 'compact',
        maximumFractionDigits: 1,
      }).format(val);
    case 'decimal':
      return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    case 'auto':
    default:
      if (Math.abs(val) >= 1_000_000) {
        return new Intl.NumberFormat(undefined, {
          notation: 'compact',
          maximumFractionDigits: 1,
        }).format(val);
      }
      return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
}

function inferDimensionAndMeasures(
  widget: WidgetConfig,
  rows: Record<string, unknown>[]
): { dim: string; secDim?: string; measures: string[] } {
  const sample = rows[0] ?? {};
  const keys = Object.keys(sample);
  const numericKeys = keys.filter((k) => rows.some((r) => toNum(r[k]) !== null));
  const stringKeys = keys.filter((k) => !numericKeys.includes(k));

  const dim = widget.dimension || stringKeys[0] || keys[0] || 'Category';
  const secDim = widget.secondaryDimension || stringKeys[1];
  const measures =
    widget.measures && widget.measures.length > 0
      ? widget.measures
      : numericKeys.length > 0
        ? [numericKeys[0]]
        : keys.length > 0
          ? [keys[0]]
          : ['Value'];

  return { dim, secDim, measures };
}

interface GroupedCategory {
  category: string;
  values: number[];
  rawPerMeasure: number[][];
}

function computeCategorySeries(
  rows: Record<string, unknown>[],
  dim: string,
  measures: string[],
  agg: AggregationType,
  sortBy?: WidgetConfig['sortBy'],
  limit?: number
): GroupedCategory[] {
  const buckets = new Map<string, number[][]>();

  for (const row of rows) {
    const key = String(row[dim] ?? 'Unknown');
    let lists = buckets.get(key);
    if (!lists) {
      lists = measures.map(() => []);
      buckets.set(key, lists);
    }
    measures.forEach((m, idx) => {
      const n = toNum(row[m]);
      if (n !== null) {
        lists![idx].push(n);
      } else if (agg === 'count') {
        lists![idx].push(1);
      }
    });
  }

  let result: GroupedCategory[] = Array.from(buckets.entries()).map(([category, rawPerMeasure]) => ({
    category,
    values: rawPerMeasure.map((arr) => aggregateValues(arr, agg)),
    rawPerMeasure,
  }));

  if (sortBy === 'asc') {
    result.sort((a, b) => (a.values[0] ?? 0) - (b.values[0] ?? 0));
  } else if (sortBy === 'desc') {
    result.sort((a, b) => (b.values[0] ?? 0) - (a.values[0] ?? 0));
  }

  if (limit && limit > 0) {
    result = result.slice(0, limit);
  }

  return result;
}

function computeMatrix(
  rows: Record<string, unknown>[],
  dim1: string,
  dim2: string,
  measure: string,
  agg: AggregationType
): { xCats: string[]; yCats: string[]; map: Map<string, number> } {
  const xSet = new Set<string>();
  const ySet = new Set<string>();
  const buckets = new Map<string, number[]>();

  for (const row of rows) {
    const x = String(row[dim1] ?? 'Unknown');
    const y = String(row[dim2] ?? 'Other');
    xSet.add(x);
    ySet.add(y);
    const k = `${x}\u0000${y}`;
    let arr = buckets.get(k);
    if (!arr) {
      arr = [];
      buckets.set(k, arr);
    }
    const n = toNum(row[measure]);
    if (n !== null) arr.push(n);
    else if (agg === 'count') arr.push(1);
  }

  const map = new Map<string, number>();
  for (const [k, arr] of buckets.entries()) {
    map.set(k, aggregateValues(arr, agg));
  }

  return {
    xCats: Array.from(xSet),
    yCats: Array.from(ySet),
    map,
  };
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : Number((num / den).toFixed(3));
}

function buildChartOption(
  widget: WidgetConfig,
  rows: Record<string, unknown>[],
  theme: DashboardTheme
): EChartsOption {
  const palette = widget.palette && widget.palette.length > 0 ? widget.palette : theme.chartPalette;
  const textColor = theme.textColor;
  const mutedColor = theme.mutedColor;
  const borderColor = theme.widgetBorder;
  const showLegend = widget.showLegend ?? true;
  const showGrid = widget.showGrid ?? true;
  const showLabels = widget.showLabels ?? false;
  const showTooltip = widget.showTooltip ?? true;
  const fmt = widget.numberFormat;

  if (!rows || rows.length === 0) {
    return {
      color: palette,
      graphic: [
        {
          type: 'text',
          left: 'center',
          top: 'middle',
          style: {
            text: 'No data available',
            fill: mutedColor,
            fontSize: 13,
            fontFamily: theme.fontFamily,
          },
        },
      ],
    };
  }

  const { dim, secDim, measures } = inferDimensionAndMeasures(widget, rows);
  const primaryMeasure = measures[0];
  const agg = widget.aggregation || 'sum';

  const baseAxisStyle = {
    axisLine: { lineStyle: { color: borderColor } },
    axisTick: { lineStyle: { color: borderColor } },
    axisLabel: { color: mutedColor, fontSize: 11, fontFamily: theme.fontFamily },
    splitLine: {
      show: showGrid,
      lineStyle: { color: borderColor, opacity: 0.45, type: 'dashed' as const },
    },
  };

  const baseTooltip = showTooltip
    ? {
        trigger: 'item' as const,
        appendToBody: true,
        confine: true,
        backgroundColor: theme.isDark ? '#0f172a' : '#ffffff',
        borderColor,
        borderWidth: 1,
        padding: [8, 12],
        textStyle: { color: textColor, fontSize: 12, fontFamily: theme.fontFamily },
        extraCssText:
          'max-height: 260px; overflow-y: auto; z-index: 99999; border-radius: 10px; box-shadow: 0 12px 32px rgba(0,0,0,0.45);',
      }
    : { show: false };

  const axisTooltip = showTooltip
    ? {
        ...baseTooltip,
        trigger: 'axis' as const,
        axisPointer: { type: 'shadow' as const },
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          if (list.length === 0) return '';
          const header = String((list[0] as { axisValueLabel?: string; name?: string })?.axisValueLabel ?? (list[0] as { name?: string })?.name ?? '');
          const nonZero = list.filter((item) => {
            const val = (item as { value?: unknown })?.value;
            const num = Array.isArray(val) ? Number(val[1] ?? val[0]) : Number(val);
            return list.length <= 4 || (!Number.isNaN(num) && num !== 0);
          });
          const rowsToShow = nonZero.length > 0 ? nonZero : list.slice(0, 5);
          const lines = rowsToShow.map((item) => {
            const p = item as { marker?: string; seriesName?: string; value?: unknown };
            const raw = Array.isArray(p.value) ? p.value[1] ?? p.value[0] : p.value;
            const num = Number(raw);
            const formatted = Number.isNaN(num) ? String(raw ?? '') : formatNumber(num, fmt);
            return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:3px;"><span>${p.marker || ''} ${p.seriesName || ''}</span><strong>${formatted}</strong></div>`;
          });
          return `<div style="font-weight:600;margin-bottom:4px;">${header}</div>${lines.join('')}`;
        },
      }
    : { show: false };

  const baseLegend = showLegend
    ? {
        show: true,
        bottom: 4,
        textStyle: { color: mutedColor, fontSize: 11, fontFamily: theme.fontFamily },
        type: 'scroll' as const,
      }
    : { show: false };

  const gridConfig = {
    left: 14,
    right: 16,
    top: 24,
    bottom: showLegend ? 36 : 16,
    containLabel: true,
  };

  const grouped = computeCategorySeries(rows, dim, measures, agg, widget.sortBy, widget.limit);
  const categories = grouped.map((g) => g.category);

  switch (widget.type) {
    case 'bar':
    case 'grouped-bar': {
      if (widget.type === 'grouped-bar' && secDim && secDim !== dim) {
        const { xCats, yCats, map } = computeMatrix(rows, dim, secDim, primaryMeasure, agg);
        const limitedX = widget.limit ? xCats.slice(0, widget.limit) : xCats;
        return {
          color: palette,
          tooltip: axisTooltip,
          legend: baseLegend,
          grid: gridConfig,
          xAxis: { type: 'category', data: limitedX, ...baseAxisStyle },
          yAxis: {
            type: 'value',
            ...baseAxisStyle,
            axisLabel: {
              ...baseAxisStyle.axisLabel,
              formatter: (v: number) => formatNumber(v, fmt),
            },
          },
          series: yCats.map((yc) => ({
            name: yc,
            type: 'bar',
            barMaxWidth: 32,
            itemStyle: { borderRadius: [4, 4, 0, 0] },
            label: { show: showLabels, position: 'top', color: textColor, fontSize: 10 },
            data: limitedX.map((xc) => map.get(`${xc}\u0000${yc}`) ?? 0),
          })),
        };
      }

      return {
        color: palette,
        tooltip: axisTooltip,
        legend: measures.length > 1 ? baseLegend : { show: false },
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: {
          type: 'value',
          ...baseAxisStyle,
          axisLabel: {
            ...baseAxisStyle.axisLabel,
            formatter: (v: number) => formatNumber(v, fmt),
          },
        },
        series: measures.map((m, idx) => ({
          name: m,
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          label: { show: showLabels, position: 'top', color: textColor, fontSize: 10 },
          data: grouped.map((g) => g.values[idx] ?? 0),
        })),
      };
    }

    case 'horizontal-bar': {
      return {
        color: palette,
        tooltip: axisTooltip,
        legend: measures.length > 1 ? baseLegend : { show: false },
        grid: gridConfig,
        xAxis: {
          type: 'value',
          ...baseAxisStyle,
          axisLabel: {
            ...baseAxisStyle.axisLabel,
            formatter: (v: number) => formatNumber(v, fmt),
          },
        },
        yAxis: { type: 'category', data: categories, ...baseAxisStyle },
        series: measures.map((m, idx) => ({
          name: m,
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { borderRadius: [0, 4, 4, 0] },
          label: { show: showLabels, position: 'right', color: textColor, fontSize: 10 },
          data: grouped.map((g) => g.values[idx] ?? 0),
        })),
      };
    }

    case 'stacked-bar': {
      if (secDim && secDim !== dim) {
        const { xCats, yCats, map } = computeMatrix(rows, dim, secDim, primaryMeasure, agg);
        const limitedX = widget.limit ? xCats.slice(0, widget.limit) : xCats;
        return {
          color: palette,
          tooltip: axisTooltip,
          legend: baseLegend,
          grid: gridConfig,
          xAxis: { type: 'category', data: limitedX, ...baseAxisStyle },
          yAxis: {
            type: 'value',
            ...baseAxisStyle,
            axisLabel: {
              ...baseAxisStyle.axisLabel,
              formatter: (v: number) => formatNumber(v, fmt),
            },
          },
          series: yCats.map((yc) => ({
            name: yc,
            type: 'bar',
            stack: 'total',
            barMaxWidth: 36,
            data: limitedX.map((xc) => map.get(`${xc}\u0000${yc}`) ?? 0),
          })),
        };
      }
      return {
        color: palette,
        tooltip: axisTooltip,
        legend: baseLegend,
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: { type: 'value', ...baseAxisStyle },
        series: measures.map((m, idx) => ({
          name: m,
          type: 'bar',
          stack: 'total',
          barMaxWidth: 36,
          data: grouped.map((g) => g.values[idx] ?? 0),
        })),
      };
    }

    case 'line':
    case 'area':
    case 'stacked-area': {
      const isArea = widget.type === 'area' || widget.type === 'stacked-area';
      const isStacked = widget.type === 'stacked-area';
      return {
        color: palette,
        tooltip: axisTooltip,
        legend: measures.length > 1 ? baseLegend : { show: false },
        grid: gridConfig,
        xAxis: { type: 'category', boundaryGap: false, data: categories, ...baseAxisStyle },
        yAxis: {
          type: 'value',
          ...baseAxisStyle,
          axisLabel: {
            ...baseAxisStyle.axisLabel,
            formatter: (v: number) => formatNumber(v, fmt),
          },
        },
        series: measures.map((m, idx) => ({
          name: m,
          type: 'line',
          smooth: true,
          stack: isStacked ? 'total' : undefined,
          areaStyle: isArea ? { opacity: isStacked ? 0.55 : 0.25 } : undefined,
          symbolSize: 6,
          label: { show: showLabels, color: textColor, fontSize: 10 },
          data: grouped.map((g) => g.values[idx] ?? 0),
        })),
      };
    }

    case 'pie':
    case 'donut': {
      const isDonut = widget.type === 'donut';
      return {
        color: palette,
        tooltip: {
          ...baseTooltip,
          trigger: 'item',
          formatter: (p: unknown) => {
            const item = p as { name?: string; value?: number; percent?: number };
            return `${item.name ?? ''}: <b>${formatNumber(Number(item.value ?? 0), fmt)}</b> (${item.percent ?? 0}%)`;
          },
        },
        legend: baseLegend,
        series: [
          {
            name: primaryMeasure,
            type: 'pie',
            radius: isDonut ? ['44%', '72%'] : '70%',
            center: ['50%', showLegend ? '45%' : '50%'],
            itemStyle: {
              borderRadius: 5,
              borderColor: theme.widgetBg,
              borderWidth: 2,
            },
            label: {
              show: showLabels,
              color: textColor,
              fontSize: 11,
              formatter: '{b}: {d}%',
            },
            data: grouped.map((g) => ({ name: g.category, value: g.values[0] ?? 0 })),
          },
        ],
      };
    }

    case 'scatter':
    case 'bubble': {
      const xKey = measures[0];
      const yKey = measures[1] || measures[0];
      const sizeKey = measures[2] || measures[1] || measures[0];
      const points = rows.slice(0, widget.limit || 500).map((r, i) => {
        const xv = measures.length >= 2 ? (toNum(r[xKey]) ?? i) : i;
        const yv = toNum(r[yKey]) ?? 0;
        const sv = Math.abs(toNum(r[sizeKey]) ?? 10);
        return {
          name: String(r[dim] ?? `Item ${i + 1}`),
          value: [xv, yv, sv],
        };
      });
      const maxSize = Math.max(1, ...points.map((p) => p.value[2]));

      return {
        color: palette,
        tooltip: {
          ...baseTooltip,
          trigger: 'item',
          formatter: (p: unknown) => {
            const item = p as { name?: string; value?: number[] };
            const v = item.value ?? [0, 0, 0];
            return `${item.name ?? ''}<br/>${xKey}: ${formatNumber(v[0], fmt)}<br/>${yKey}: ${formatNumber(v[1], fmt)}`;
          },
        },
        grid: gridConfig,
        xAxis: { type: 'value', name: measures.length >= 2 ? xKey : 'Index', ...baseAxisStyle },
        yAxis: { type: 'value', name: yKey, ...baseAxisStyle },
        series: [
          {
            type: 'scatter',
            symbolSize:
              widget.type === 'bubble'
                ? (val: number[]) => Math.max(10, Math.min(48, (val[2] / maxSize) * 44))
                : 9,
            itemStyle: { opacity: 0.8 },
            data: points,
          },
        ],
      };
    }

    case 'radar': {
      const limited = grouped.slice(0, 8);
      const maxVal = Math.max(
        1,
        ...limited.flatMap((g) => g.values.map((v) => Math.abs(v)))
      );
      return {
        color: palette,
        tooltip: baseTooltip,
        legend: baseLegend,
        radar: {
          indicator: limited.map((g) => ({ name: g.category, max: maxVal * 1.15 })),
          axisName: { color: mutedColor, fontSize: 11 },
          splitLine: { lineStyle: { color: borderColor, opacity: 0.5 } },
          splitArea: { show: false },
        },
        series: [
          {
            type: 'radar',
            data: measures.map((m, idx) => ({
              name: m,
              value: limited.map((g) => g.values[idx] ?? 0),
              areaStyle: { opacity: 0.2 },
            })),
          },
        ],
      };
    }

    case 'funnel': {
      const sorted = [...grouped].sort((a, b) => (b.values[0] ?? 0) - (a.values[0] ?? 0));
      return {
        color: palette,
        tooltip: baseTooltip,
        legend: baseLegend,
        series: [
          {
            name: primaryMeasure,
            type: 'funnel',
            left: '10%',
            top: 16,
            bottom: showLegend ? 40 : 16,
            width: '80%',
            sort: 'descending',
            gap: 3,
            label: { show: true, position: 'inside', color: '#ffffff', fontSize: 11 },
            data: sorted.map((g) => ({ name: g.category, value: g.values[0] ?? 0 })),
          },
        ],
      };
    }

    case 'gauge': {
      const allVals = rows
        .map((r) => toNum(r[primaryMeasure]))
        .filter((n): n is number => n !== null);
      const val = aggregateValues(allVals, agg);
      const max = widget.targetValue || Math.max(100, Math.ceil(val * 1.25));
      return {
        color: palette,
        tooltip: baseTooltip,
        series: [
          {
            type: 'gauge',
            startAngle: 210,
            endAngle: -30,
            radius: '92%',
            center: ['50%', '58%'],
            min: 0,
            max,
            progress: { show: true, roundCap: true, width: 10, itemStyle: { color: palette[0] } },
            axisLine: { roundCap: true, lineStyle: { width: 10, color: [[1, borderColor]] } },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            pointer: { show: false },
            title: { show: true, offsetCenter: [0, '38%'], color: mutedColor, fontSize: 11 },
            detail: {
              valueAnimation: true,
              fontSize: 16,
              fontWeight: 700,
              color: textColor,
              offsetCenter: [0, '-4%'],
              formatter: (v: number) => `${Math.round((v / Math.max(1, max)) * 100)}%`,
            },
            data: [{ value: Number(val.toFixed(2)), name: formatNumber(val, fmt || 'compact') }],
          },
        ],
      };
    }

    case 'waterfall': {
      let running = 0;
      const baseData: number[] = [];
      const posData: (number | string)[] = [];
      const negData: (number | string)[] = [];
      grouped.forEach((g) => {
        const v = g.values[0] ?? 0;
        if (v >= 0) {
          baseData.push(running);
          posData.push(v);
          negData.push('-');
          running += v;
        } else {
          running += v;
          baseData.push(running);
          posData.push('-');
          negData.push(Math.abs(v));
        }
      });
      return {
        color: [palette[3] || '#10b981', palette[7] || '#ef4444'],
        tooltip: axisTooltip,
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: { type: 'value', ...baseAxisStyle },
        series: [
          {
            name: 'Base',
            type: 'bar',
            stack: 'waterfall',
            itemStyle: { borderColor: 'transparent', color: 'transparent' },
            emphasis: { itemStyle: { borderColor: 'transparent', color: 'transparent' } },
            data: baseData,
          },
          {
            name: 'Increase',
            type: 'bar',
            stack: 'waterfall',
            label: { show: showLabels, position: 'top', color: textColor },
            data: posData,
          },
          {
            name: 'Decrease',
            type: 'bar',
            stack: 'waterfall',
            label: { show: showLabels, position: 'bottom', color: textColor },
            data: negData,
          },
        ],
      };
    }

    case 'treemap':
    case 'sunburst': {
      let treeData: Array<{ name: string; value?: number; children?: Array<{ name: string; value: number }> }>;
      if (secDim && secDim !== dim) {
        const { xCats, yCats, map } = computeMatrix(rows, dim, secDim, primaryMeasure, agg);
        treeData = xCats.map((xc) => ({
          name: xc,
          children: yCats
            .map((yc) => ({ name: yc, value: Math.max(0, map.get(`${xc}\u0000${yc}`) ?? 0) }))
            .filter((c) => c.value > 0),
        }));
      } else {
        treeData = grouped.map((g) => ({ name: g.category, value: Math.max(0, g.values[0] ?? 0) }));
      }

      if (widget.type === 'treemap') {
        return {
          color: palette,
          tooltip: baseTooltip,
          series: [
            {
              type: 'treemap',
              roam: false,
              breadcrumb: { show: false },
              label: { show: true, color: '#ffffff', fontSize: 11 },
              itemStyle: { borderColor: theme.widgetBg, borderWidth: 2 },
              data: treeData,
            },
          ],
        };
      }
      return {
        color: palette,
        tooltip: baseTooltip,
        series: [
          {
            type: 'sunburst',
            radius: ['16%', '86%'],
            label: { color: '#ffffff', fontSize: 10, rotate: 'radial' },
            itemStyle: { borderColor: theme.widgetBg, borderWidth: 1.5 },
            data: treeData,
          },
        ],
      };
    }

    case 'heatmap': {
      const yDim = secDim && secDim !== dim ? secDim : dim;
      const { xCats, yCats, map } = computeMatrix(rows, dim, yDim, primaryMeasure, agg);
      const data: [number, number, number][] = [];
      let minV = Infinity;
      let maxV = -Infinity;
      xCats.forEach((xc, xi) => {
        yCats.forEach((yc, yi) => {
          const val = map.get(`${xc}\u0000${yc}`) ?? 0;
          if (val < minV) minV = val;
          if (val > maxV) maxV = val;
          data.push([xi, yi, Number(val.toFixed(2))]);
        });
      });
      if (!Number.isFinite(minV)) minV = 0;
      if (!Number.isFinite(maxV) || maxV === minV) maxV = minV + 1;

      return {
        tooltip: { ...baseTooltip, position: 'top' },
        grid: { ...gridConfig, bottom: 44 },
        xAxis: { type: 'category', data: xCats, ...baseAxisStyle },
        yAxis: { type: 'category', data: yCats, ...baseAxisStyle },
        visualMap: {
          min: minV,
          max: maxV,
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 2,
          textStyle: { color: mutedColor, fontSize: 10 },
          inRange: { color: [theme.widgetBg, palette[0], palette[1] || palette[0]] },
        },
        series: [
          {
            type: 'heatmap',
            data,
            label: { show: showLabels, color: textColor, fontSize: 10 },
          },
        ],
      };
    }

    case 'calendar-heatmap': {
      const dateBuckets = new Map<string, number[]>();
      for (const r of rows) {
        const raw = r[dim];
        if (!raw) continue;
        const d = new Date(String(raw));
        if (Number.isNaN(d.getTime())) continue;
        const iso = d.toISOString().slice(0, 10);
        const arr = dateBuckets.get(iso) ?? [];
        const v = toNum(r[primaryMeasure]);
        if (v !== null) arr.push(v);
        else arr.push(1);
        dateBuckets.set(iso, arr);
      }

      if (dateBuckets.size > 0) {
        const calData: [string, number][] = Array.from(dateBuckets.entries()).map(([k, arr]) => [
          k,
          Number(aggregateValues(arr, agg).toFixed(2)),
        ]);
        calData.sort((a, b) => a[0].localeCompare(b[0]));
        const year = calData[0][0].slice(0, 4);
        const vals = calData.map((d) => d[1]);
        const minV = Math.min(...vals);
        const maxV = Math.max(minV + 1, ...vals);

        return {
          tooltip: baseTooltip,
          visualMap: {
            min: minV,
            max: maxV,
            orient: 'horizontal',
            left: 'center',
            bottom: 4,
            textStyle: { color: mutedColor, fontSize: 10 },
            inRange: { color: [theme.widgetBg, palette[0]] },
          },
          calendar: {
            top: 28,
            left: 34,
            right: 16,
            bottom: 46,
            range: year,
            itemStyle: { borderWidth: 1, borderColor },
            yearLabel: { color: mutedColor },
            dayLabel: { color: mutedColor },
            monthLabel: { color: mutedColor },
          },
          series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: calData }],
        };
      }

      // Fallback to 7-column activity heatmap when dimension is not date-formatted
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const vals = grouped.map((g, i) => [i % 7, Math.floor(i / 7), g.values[0] ?? 0]);
      const nums = vals.map((v) => v[2]);
      return {
        tooltip: baseTooltip,
        grid: gridConfig,
        xAxis: { type: 'category', data: days, ...baseAxisStyle },
        yAxis: { type: 'category', data: ['W1', 'W2', 'W3', 'W4', 'W5'], ...baseAxisStyle },
        visualMap: {
          min: Math.min(0, ...nums),
          max: Math.max(1, ...nums),
          orient: 'horizontal',
          left: 'center',
          bottom: 2,
          inRange: { color: [theme.widgetBg, palette[0]] },
        },
        series: [{ type: 'heatmap', data: vals }],
      };
    }

    case 'boxplot':
    case 'violin': {
      const boxData = grouped.map((g) => {
        const sorted = [...(g.rawPerMeasure[0] ?? [0])].sort((a, b) => a - b);
        if (sorted.length === 0) return [0, 0, 0, 0, 0];
        const q = (p: number) => {
          const idx = (sorted.length - 1) * p;
          const lo = Math.floor(idx);
          const hi = Math.ceil(idx);
          return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
        };
        return [sorted[0], q(0.25), q(0.5), q(0.75), sorted[sorted.length - 1]];
      });

      const scatterOverlay =
        widget.type === 'violin'
          ? grouped.flatMap((g, idx) =>
              (g.rawPerMeasure[0] ?? []).slice(0, 40).map((v) => [idx, v])
            )
          : [];

      return {
        color: palette,
        tooltip: { ...baseTooltip, trigger: 'item' },
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: { type: 'value', ...baseAxisStyle },
        series: [
          {
            name: primaryMeasure,
            type: 'boxplot',
            itemStyle: { color: palette[0], borderColor: textColor },
            data: boxData,
          },
          ...(widget.type === 'violin'
            ? [
                {
                  name: 'Distribution',
                  type: 'scatter' as const,
                  symbolSize: 5,
                  itemStyle: { color: palette[1] || palette[0], opacity: 0.55 },
                  data: scatterOverlay,
                },
              ]
            : []),
        ],
      };
    }

    case 'candlestick': {
      const ohlc = grouped.map((g) => {
        if (measures.length >= 4) {
          return [
            g.values[0] ?? 0,
            g.values[1] ?? 0,
            g.values[2] ?? 0,
            g.values[3] ?? 0,
          ];
        }
        const arr = g.rawPerMeasure[0] ?? [0];
        const open = arr[0] ?? 0;
        const close = arr[arr.length - 1] ?? open;
        const low = Math.min(...arr);
        const high = Math.max(...arr);
        return [open, close, low, high];
      });

      return {
        tooltip: axisTooltip,
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: { type: 'value', scale: true, ...baseAxisStyle },
        series: [
          {
            type: 'candlestick',
            itemStyle: {
              color: '#10b981',
              color0: '#ef4444',
              borderColor: '#10b981',
              borderColor0: '#ef4444',
            },
            data: ohlc,
          },
        ],
      };
    }

    case 'histogram':
    case 'distribution': {
      const nums = rows
        .map((r) => toNum(r[primaryMeasure]))
        .filter((n): n is number => n !== null);
      if (nums.length === 0) {
        return { graphic: [{ type: 'text', left: 'center', top: 'middle', style: { text: 'No numeric values', fill: mutedColor } }] };
      }
      const minV = Math.min(...nums);
      const maxV = Math.max(...nums);
      const bins = Math.min(14, Math.max(5, Math.ceil(Math.sqrt(nums.length))));
      const step = maxV === minV ? 1 : (maxV - minV) / bins;
      const counts = new Array<number>(bins).fill(0);
      const labels: string[] = [];

      for (let i = 0; i < bins; i++) {
        const lo = minV + i * step;
        const hi = lo + step;
        labels.push(`${formatNumber(lo, fmt)}–${formatNumber(hi, fmt)}`);
      }
      for (const n of nums) {
        const idx = Math.min(bins - 1, Math.floor((n - minV) / step));
        counts[idx]++;
      }

      return {
        color: palette,
        tooltip: axisTooltip,
        grid: gridConfig,
        xAxis: { type: 'category', data: labels, ...baseAxisStyle },
        yAxis: { type: 'value', name: 'Frequency', ...baseAxisStyle },
        series: [
          {
            name: 'Count',
            type: 'bar',
            barWidth: '90%',
            itemStyle: { borderRadius: [3, 3, 0, 0], opacity: 0.85 },
            data: counts,
          },
          ...(widget.type === 'distribution'
            ? [
                {
                  name: 'Density Curve',
                  type: 'line' as const,
                  smooth: true,
                  symbol: 'none',
                  lineStyle: { width: 2.5, color: palette[1] || '#f59e0b' },
                  data: counts,
                },
              ]
            : []),
        ],
      };
    }

    case 'pareto': {
      const sorted = [...grouped].sort((a, b) => (b.values[0] ?? 0) - (a.values[0] ?? 0));
      const total = sorted.reduce((s, g) => s + Math.max(0, g.values[0] ?? 0), 0) || 1;
      let cum = 0;
      const cumPct = sorted.map((g) => {
        cum += Math.max(0, g.values[0] ?? 0);
        return Number(((cum / total) * 100).toFixed(1));
      });
      return {
        color: palette,
        tooltip: axisTooltip,
        legend: baseLegend,
        grid: gridConfig,
        xAxis: { type: 'category', data: sorted.map((g) => g.category), ...baseAxisStyle },
        yAxis: [
          { type: 'value', name: primaryMeasure, ...baseAxisStyle },
          {
            type: 'value',
            name: 'Cumulative %',
            min: 0,
            max: 100,
            ...baseAxisStyle,
            axisLabel: { ...baseAxisStyle.axisLabel, formatter: '{value}%' },
          },
        ],
        series: [
          {
            name: primaryMeasure,
            type: 'bar',
            barMaxWidth: 34,
            data: sorted.map((g) => g.values[0] ?? 0),
          },
          {
            name: 'Cumulative %',
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            data: cumPct,
          },
        ],
      };
    }

    case 'sankey': {
      const targetDim = secDim && secDim !== dim ? secDim : dim;
      const linkMap = new Map<string, number>();
      const nodeSet = new Set<string>();
      for (const r of rows.slice(0, 300)) {
        const s = `${String(r[dim] ?? 'Source')}`;
        const t = `${String(r[targetDim] ?? 'Target')} `;
        nodeSet.add(s);
        nodeSet.add(t);
        const val = Math.max(0.1, Math.abs(toNum(r[primaryMeasure]) ?? 1));
        const key = `${s}\u0000${t}`;
        linkMap.set(key, (linkMap.get(key) ?? 0) + val);
      }
      const nodes = Array.from(nodeSet).map((name) => ({ name }));
      const links = Array.from(linkMap.entries())
        .map(([k, value]) => {
          const [source, target] = k.split('\u0000');
          return { source, target, value: Number(value.toFixed(2)) };
        })
        .slice(0, 60);

      return {
        color: palette,
        tooltip: baseTooltip,
        series: [
          {
            type: 'sankey',
            emphasis: { focus: 'adjacency' },
            label: { color: textColor, fontSize: 11 },
            lineStyle: { color: 'gradient', curveness: 0.5, opacity: 0.45 },
            data: nodes,
            links,
          },
        ],
      };
    }

    case 'chord':
    case 'network': {
      const targetDim = secDim && secDim !== dim ? secDim : dim;
      const nodeSet = new Set<string>();
      const linkMap = new Map<string, number>();
      for (const r of rows.slice(0, 200)) {
        const s = String(r[dim] ?? 'Node A');
        const t = String(r[targetDim] ?? 'Node B');
        nodeSet.add(s);
        nodeSet.add(t);
        if (s !== t) {
          const k = `${s}\u0000${t}`;
          linkMap.set(k, (linkMap.get(k) ?? 0) + Math.abs(toNum(r[primaryMeasure]) ?? 1));
        }
      }
      const nodes = Array.from(nodeSet).slice(0, 32).map((name, i) => ({
        name,
        symbolSize: 18,
        itemStyle: { color: palette[i % palette.length] },
      }));
      const validNames = new Set(nodes.map((n) => n.name));
      const links = Array.from(linkMap.entries())
        .map(([k, val]) => {
          const [source, target] = k.split('\u0000');
          return { source, target, value: val };
        })
        .filter((l) => validNames.has(l.source) && validNames.has(l.target));

      return {
        color: palette,
        tooltip: baseTooltip,
        series: [
          {
            type: 'graph',
            layout: widget.type === 'chord' ? 'circular' : 'force',
            roam: true,
            label: { show: true, position: 'right', color: textColor, fontSize: 10 },
            force: widget.type === 'network' ? { repulsion: 160, edgeLength: 75 } : undefined,
            lineStyle: {
              color: 'source',
              curveness: widget.type === 'chord' ? 0.35 : 0.15,
              opacity: 0.65,
            },
            data: nodes,
            links,
          },
        ],
      };
    }

    case 'tree': {
      const children = grouped.slice(0, 24).map((g) => ({
        name: `${g.category} (${formatNumber(g.values[0] ?? 0, fmt)})`,
        value: g.values[0] ?? 0,
      }));
      return {
        color: palette,
        tooltip: baseTooltip,
        series: [
          {
            type: 'tree',
            data: [{ name: widget.title || dim, children }],
            top: '6%',
            left: '14%',
            bottom: '6%',
            right: '24%',
            symbolSize: 8,
            label: { position: 'left', verticalAlign: 'middle', align: 'right', color: textColor, fontSize: 11 },
            leaves: {
              label: { position: 'right', verticalAlign: 'middle', align: 'left', color: textColor, fontSize: 11 },
            },
            expandAndCollapse: true,
          },
        ],
      };
    }

    case 'parallel': {
      const dims = measures.length >= 2 ? measures : Object.keys(rows[0] ?? {}).filter((k) => toNum(rows[0][k]) !== null);
      const parallelAxis = dims.map((d, i) => ({ dim: i, name: d }));
      const data = rows.slice(0, 150).map((r) => dims.map((d) => toNum(r[d]) ?? 0));
      return {
        color: palette,
        tooltip: baseTooltip,
        parallelAxis,
        parallel: {
          left: '6%',
          right: '8%',
          bottom: 24,
          top: 32,
          parallelAxisDefault: {
            nameTextStyle: { color: textColor, fontSize: 11 },
            axisLine: { lineStyle: { color: borderColor } },
            axisLabel: { color: mutedColor, fontSize: 10 },
          },
        },
        series: [{ type: 'parallel', lineStyle: { width: 1.5, opacity: 0.55 }, data }],
      };
    }

    case 'correlation': {
      const numericCols = Object.keys(rows[0] ?? {}).filter((k) =>
        rows.some((r) => toNum(r[k]) !== null)
      );
      const cols = measures.length >= 2 ? measures : numericCols.slice(0, 8);
      const colData = cols.map((c) => rows.map((r) => toNum(r[c]) ?? 0));
      const matrixData: [number, number, number][] = [];
      for (let i = 0; i < cols.length; i++) {
        for (let j = 0; j < cols.length; j++) {
          matrixData.push([i, j, pearsonCorrelation(colData[i], colData[j])]);
        }
      }
      return {
        tooltip: { ...baseTooltip, position: 'top' },
        grid: { ...gridConfig, bottom: 48 },
        xAxis: { type: 'category', data: cols, ...baseAxisStyle },
        yAxis: { type: 'category', data: cols, ...baseAxisStyle },
        visualMap: {
          min: -1,
          max: 1,
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 2,
          textStyle: { color: mutedColor, fontSize: 10 },
          inRange: { color: ['#ef4444', theme.widgetBg, '#10b981'] },
        },
        series: [
          {
            type: 'heatmap',
            data: matrixData,
            label: { show: true, color: textColor, fontSize: 10 },
          },
        ],
      };
    }

    case 'regression': {
      const xKey = measures.length >= 2 ? measures[0] : 'Index';
      const yKey = measures.length >= 2 ? measures[1] : measures[0];
      const pts: [number, number][] = rows.slice(0, 300).map((r, i) => [
        measures.length >= 2 ? (toNum(r[xKey]) ?? i) : i,
        toNum(r[yKey]) ?? 0,
      ]);
      const n = pts.length || 1;
      const meanX = pts.reduce((s, p) => s + p[0], 0) / n;
      const meanY = pts.reduce((s, p) => s + p[1], 0) / n;
      let num = 0;
      let den = 0;
      for (const [x, y] of pts) {
        num += (x - meanX) * (y - meanY);
        den += (x - meanX) * (x - meanX);
      }
      const slope = den === 0 ? 0 : num / den;
      const intercept = meanY - slope * meanX;
      const minX = Math.min(...pts.map((p) => p[0]));
      const maxX = Math.max(...pts.map((p) => p[0]));

      return {
        color: palette,
        tooltip: { ...baseTooltip, trigger: 'item' },
        legend: baseLegend,
        grid: gridConfig,
        xAxis: { type: 'value', name: xKey, ...baseAxisStyle },
        yAxis: { type: 'value', name: yKey, ...baseAxisStyle },
        series: [
          { name: 'Observed', type: 'scatter', symbolSize: 7, data: pts },
          {
            name: 'Regression Line',
            type: 'line',
            symbol: 'none',
            lineStyle: { width: 2.5, type: 'solid', color: palette[1] || '#f59e0b' },
            data: [
              [minX, slope * minX + intercept],
              [maxX, slope * maxX + intercept],
            ],
          },
        ],
      };
    }

    case 'trend':
    case 'forecast': {
      const vals = grouped.map((g) => g.values[0] ?? 0);
      const n = vals.length;
      const meanX = (n - 1) / 2;
      const meanY = vals.reduce((a, b) => a + b, 0) / Math.max(1, n);
      let num = 0;
      let den = 0;
      vals.forEach((y, x) => {
        num += (x - meanX) * (y - meanY);
        den += (x - meanX) * (x - meanX);
      });
      const slope = den === 0 ? 0 : num / den;
      const intercept = meanY - slope * meanX;

      if (widget.type === 'trend') {
        return {
          color: palette,
          tooltip: axisTooltip,
          legend: baseLegend,
          grid: gridConfig,
          xAxis: { type: 'category', data: categories, ...baseAxisStyle },
          yAxis: { type: 'value', ...baseAxisStyle },
          series: [
            { name: primaryMeasure, type: 'line', smooth: true, data: vals },
            {
              name: 'Trend',
              type: 'line',
              symbol: 'none',
              lineStyle: { type: 'dashed', width: 2, color: palette[1] || '#f59e0b' },
              data: vals.map((_, i) => Number((slope * i + intercept).toFixed(2))),
            },
          ],
        };
      }

      const horizon = Math.max(3, Math.round(n * 0.25));
      const allCats = [
        ...categories,
        ...Array.from({ length: horizon }, (_, i) => `+P${i + 1}`),
      ];
      const actualSeries: (number | null)[] = [
        ...vals,
        ...new Array<null>(horizon).fill(null),
      ];
      const forecastSeries: (number | null)[] = [
        ...new Array<null>(Math.max(0, n - 1)).fill(null),
        vals[n - 1] ?? 0,
        ...Array.from({ length: horizon }, (_, i) =>
          Number((slope * (n + i) + intercept).toFixed(2))
        ),
      ];

      return {
        color: palette,
        tooltip: axisTooltip,
        legend: baseLegend,
        grid: gridConfig,
        xAxis: { type: 'category', data: allCats, ...baseAxisStyle },
        yAxis: { type: 'value', ...baseAxisStyle },
        series: [
          { name: 'Actual', type: 'line', smooth: true, data: actualSeries },
          {
            name: 'Forecast',
            type: 'line',
            smooth: true,
            lineStyle: { type: 'dashed', width: 2.5, color: palette[1] || '#22d3ee' },
            data: forecastSeries,
          },
        ],
      };
    }

    default:
      return {
        color: palette,
        tooltip: axisTooltip,
        grid: gridConfig,
        xAxis: { type: 'category', data: categories, ...baseAxisStyle },
        yAxis: { type: 'value', ...baseAxisStyle },
        series: [{ name: primaryMeasure, type: 'bar', data: grouped.map((g) => g.values[0] ?? 0) }],
      };
  }
}

export const EChartRenderer: React.FC<EChartRendererProps> = ({
  widget,
  rows,
  theme,
  onDataClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const onClickRef = useRef(onDataClick);
  onClickRef.current = onDataClick;

  const option = useMemo(() => buildChartOption(widget, rows, theme), [widget, rows, theme]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el);
    chartRef.current = chart;

    chart.on('click', (params: { name?: string }) => {
      if (onClickRef.current && params.name) {
        onClickRef.current(String(params.name));
      }
    });

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setOption(option, { notMerge: true });
    }
  }, [option]);

  return <div ref={containerRef} className="w-full h-full min-h-[120px]" />;
};
