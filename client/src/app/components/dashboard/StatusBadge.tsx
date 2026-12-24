const TONES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  'awaiting payment': 'bg-orange-100 text-orange-700',
  confirmed: 'bg-blue-100 text-blue-700',
  completed: 'bg-emerald-100 text-emerald-700',
  paid: 'bg-emerald-100 text-emerald-700',
  active: 'bg-emerald-100 text-emerald-700',
  published: 'bg-emerald-100 text-emerald-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  failed: 'bg-red-100 text-red-700',
  deactivated: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-200 text-gray-600',
  inactive: 'bg-gray-200 text-gray-600',
  hidden: 'bg-gray-200 text-gray-600',
  refunded: 'bg-purple-100 text-purple-700',
};

export function statusBadgeClass(status: string) {
  return TONES[status.trim().toLowerCase()] || 'bg-gray-100 text-gray-600';
}

export default function StatusBadge({
  status,
  className = '',
}: {
  status: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(status)} ${className}`}
    >
      {status}
    </span>
  );
}
