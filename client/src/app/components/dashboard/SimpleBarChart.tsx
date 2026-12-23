export interface ChartDatum {
  label: string;
  value: number;
}

interface SimpleBarChartProps {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  emptyMessage?: string;
}

export default function SimpleBarChart({
  data,
  formatValue = (value) => String(value),
  emptyMessage = 'No data available yet.',
}: SimpleBarChartProps) {
  const max = Math.max(...data.map((item) => item.value), 0);

  if (data.length === 0 || max <= 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50 text-sm text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="flex h-52 items-end gap-3 overflow-x-auto pb-1" role="img" aria-label="Bar chart">
      {data.map((item) => (
        <div key={item.label} className="flex h-full min-w-14 flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[11px] font-semibold text-gray-600">{formatValue(item.value)}</span>
          <div className="flex w-full flex-1 items-end justify-center">
            <div
              className="w-8 max-w-full rounded-t-lg bg-gradient-to-t from-orange-600 to-orange-400 transition-all"
              style={{ height: `${Math.max(4, (item.value / max) * 100)}%` }}
              title={`${item.label}: ${formatValue(item.value)}`}
            />
          </div>
          <span className="max-w-full truncate text-[11px] text-gray-500" title={item.label}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
