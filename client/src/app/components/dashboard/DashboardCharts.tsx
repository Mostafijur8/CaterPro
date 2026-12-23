export interface ChartDatum {
  label: string;
  value: number;
}

const CHART_PALETTE = [
  '#f97316',
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#f43f5e',
  '#f59e0b',
  '#06b6d4',
  '#84cc16',
];

const NAMED_COLORS: Array<[string, string]> = [
  ['pending', '#f59e0b'],
  ['confirmed', '#3b82f6'],
  ['completed', '#10b981'],
  ['rejected', '#ef4444'],
  ['cancelled', '#64748b'],
  ['canceled', '#64748b'],
  ['bkash', '#e2136e'],
  ['nagad', '#f97316'],
  ['rocket', '#8b5cf6'],
  ['upay', '#0ea5e9'],
  ['card', '#3b82f6'],
  ['bank', '#14b8a6'],
  ['cash', '#f59e0b'],
  ['stripe', '#6366f1'],
  ['sslcommerz', '#22c55e'],
  ['paypal', '#0ea5e9'],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getChartColor(label: string, index: number): string {
  const normalized = label.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const [key, color] of NAMED_COLORS) {
    if (normalized === key || normalized.includes(key)) {
      return color;
    }
  }

  return CHART_PALETTE[index % CHART_PALETTE.length];
}

export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);

  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  }

  if (abs >= 100_000) {
    return `${(value / 100_000).toFixed(abs >= 1_000_000 ? 0 : 1).replace(/\.0$/, '')}L`;
  }

  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}k`;
  }

  return value.toLocaleString('en-BD');
}

function formatMonthLabel(label: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(label.trim());

  if (!match) return label;

  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return label;

  return `${MONTHS[monthIndex]} ${match[1].slice(-2)}`;
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50 px-3 text-center text-[11px] text-gray-500 sm:h-32 sm:rounded-xl sm:px-4 sm:text-xs">
      {message}
    </div>
  );
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const afterNext = points[index + 2] ?? next;

    const control1X = current.x + (next.x - previous.x) / 6;
    const control1Y = current.y + (next.y - previous.y) / 6;
    const control2X = next.x - (afterNext.x - current.x) / 6;
    const control2Y = next.y - (afterNext.y - current.y) / 6;

    path += ` C ${control1X.toFixed(1)} ${control1Y.toFixed(1)}, ${control2X.toFixed(1)} ${control2Y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  return path;
}

interface AreaChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  compactValue?: (value: number) => string;
  emptyMessage?: string;
  ariaLabel?: string;
  gradientId?: string;
}

export function AreaChart({
  data,
  formatValue = (value) => value.toLocaleString('en-BD'),
  compactValue = formatCompactNumber,
  emptyMessage = 'No data available yet.',
  ariaLabel = 'Area chart',
  gradientId = 'dashboard-area-chart',
}: AreaChartProps) {
  const maxValue = Math.max(...data.map((item) => item.value), 0);

  if (data.length === 0 || maxValue <= 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  const width = 620;
  const height = 200;
  const padding = { top: 14, right: 16, bottom: 30, left: 52 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const baselineY = padding.top + plotHeight;

  const points = data.map((item, index) => {
    const x =
      data.length === 1
        ? padding.left + plotWidth / 2
        : padding.left + (index / (data.length - 1)) * plotWidth;
    const y = padding.top + plotHeight - (item.value / maxValue) * plotHeight;

    return {
      ...item,
      x,
      y,
      color: getChartColor(item.label, index),
    };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : '';
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <div className="overflow-x-auto pb-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto min-w-[250px] w-full sm:min-w-[300px]"
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={`${gradientId}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#c084fc" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id={`${gradientId}-stroke`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="50%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = padding.top + plotHeight - tick * plotHeight;
          const tickValue = maxValue * tick;

          return (
            <g key={tick}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={tick === 0 ? undefined : '4 5'}
              />
              <text
                x={padding.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#94a3b8"
              >
                {compactValue(tickValue)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradientId}-fill)`} />}

        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={`url(#${gradientId}-stroke)`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <circle cx={point.x} cy={point.y} r="9" fill="transparent">
              <title>{`${formatMonthLabel(point.label)}: ${formatValue(point.value)}`}</title>
            </circle>
            <circle
              cx={point.x}
              cy={point.y}
              r="3.5"
              fill="#ffffff"
              stroke={point.color}
              strokeWidth="2"
            />
            {(index % labelStep === 0 || index === points.length - 1) && (
              <text
                x={point.x}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                {formatMonthLabel(point.label)}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

interface ColorfulBarChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  compactValue?: (value: number) => string;
  emptyMessage?: string;
  ariaLabel?: string;
}

export function ColorfulBarChart({
  data,
  formatValue = (value) => value.toLocaleString('en-BD'),
  compactValue = formatCompactNumber,
  emptyMessage = 'No data available yet.',
  ariaLabel = 'Bar chart',
}: ColorfulBarChartProps) {
  const maxValue = Math.max(...data.map((item) => item.value), 0);

  if (data.length === 0 || maxValue <= 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  return (
    <div
      className="flex h-32 items-stretch gap-1 overflow-x-auto px-0.5 pb-1 sm:h-40 sm:gap-1.5"
      role="img"
      aria-label={ariaLabel}
    >
      {data.map((item, index) => {
        const color = getChartColor(item.label, index);
        const heightPercent = Math.max(6, (item.value / maxValue) * 100);

        return (
          <div
            key={`${item.label}-${index}`}
            className="flex min-w-[34px] flex-1 flex-col items-center justify-end gap-1 sm:min-w-[40px] sm:gap-1.5"
          >
            <span
              className="text-[9px] font-bold text-gray-700 sm:text-[10px]"
              title={formatValue(item.value)}
            >
              {compactValue(item.value)}
            </span>
            <div className="flex w-full flex-1 items-end justify-center rounded-md border border-slate-100 bg-slate-50/80 px-1 py-1 sm:rounded-lg sm:px-1.5 sm:py-1.5">
              <div className="flex h-full w-full max-w-5 items-end sm:max-w-8">
                <div
                  className="w-full rounded-t transition-[filter] duration-200 hover:brightness-90 sm:rounded-t-md"
                  style={{
                    height: `${heightPercent}%`,
                    minHeight: '5px',
                    backgroundColor: color,
                    boxShadow: `0 6px 14px -10px ${color}`,
                  }}
                  title={`${item.label}: ${formatValue(item.value)}`}
                />
              </div>
            </div>
            <span
              className="max-w-full truncate text-[9px] font-medium text-gray-500 sm:text-[10px]"
              title={item.label}
            >
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface DonutChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  compactValue?: (value: number) => string;
  emptyMessage?: string;
  centerLabel?: string;
  ariaLabel?: string;
}

export function DonutChart({
  data,
  formatValue = (value) => value.toLocaleString('en-BD'),
  compactValue = formatCompactNumber,
  emptyMessage = 'No data available yet.',
  centerLabel = 'Total',
  ariaLabel = 'Donut chart',
}: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0);

  if (data.length === 0 || total <= 0) {
    return <EmptyChart message={emptyMessage} />;
  }

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const series = data.map((item, index) => ({
    ...item,
    value: Math.max(0, item.value),
    color: getChartColor(item.label, index),
  }));
  const positiveSeries = series.filter((item) => item.value > 0);
  let offset = 0;

  const segments = positiveSeries.map((item) => {
    const fraction = item.value / total;
    const segmentLength = fraction * circumference;
    const gap = positiveSeries.length > 1 ? Math.min(3.5, segmentLength * 0.25) : 0;
    const dashLength = Math.max(segmentLength - gap, 0.5);
    const segment = {
      ...item,
      dashLength,
      dashOffset: -offset,
    };
    offset += segmentLength;
    return segment;
  });

  return (
    <div
      className="grid items-center gap-2 sm:grid-cols-[minmax(0,128px)_minmax(0,1fr)] sm:gap-3"
      role="img"
      aria-label={ariaLabel}
    >
      <div className="mx-auto w-28 sm:w-full">
        <svg viewBox="0 0 200 200" className="h-auto w-full">
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="24"
          />
          <g transform="rotate(-90 100 100)">
            {segments.map((segment) => (
              <circle
                key={segment.label}
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={segment.color}
                strokeWidth="24"
                strokeDasharray={`${segment.dashLength} ${circumference - segment.dashLength}`}
                strokeDashoffset={segment.dashOffset}
              >
                <title>{`${segment.label}: ${formatValue(segment.value)} (${Math.round((segment.value / total) * 100)}%)`}</title>
              </circle>
            ))}
          </g>
          <text
            x="100"
            y="91"
            textAnchor="middle"
            fontSize="14"
            fill="#94a3b8"
          >
            {centerLabel}
          </text>
          <text
            x="100"
            y="120"
            textAnchor="middle"
            fontSize="27"
            fontWeight="700"
            fill="#1f2937"
          >
            {compactValue(total)}
          </text>
        </svg>
      </div>

      <ul className="space-y-1 sm:space-y-1.5">
        {series.map((item) => {
          const percent = total > 0 ? Math.round((item.value / total) * 100) : 0;

          return (
            <li
              key={item.label}
              className="flex items-center justify-between gap-2 text-[11px] sm:text-xs"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-gray-600">{item.label}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="font-semibold text-gray-900">{formatValue(item.value)}</span>
                <span className="ml-1 text-[9px] text-gray-400 sm:ml-1.5 sm:text-[10px]">{percent}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
