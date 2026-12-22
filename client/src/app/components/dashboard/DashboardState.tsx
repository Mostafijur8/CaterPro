interface DashboardStateProps {
  type: 'loading' | 'empty' | 'error';
  title?: string;
  message?: string;
}

export default function DashboardState({
  type,
  title,
  message,
}: DashboardStateProps) {
  if (type === 'loading') {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm" role="status">
        <div className="h-5 w-40 animate-pulse rounded bg-gray-200" />
        <div className="mt-4 space-y-2">
          <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    );
  }

  if (type === 'error') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
      >
        <p className="font-bold">{title || 'Something went wrong'}</p>
        {message && <p className="mt-1">{message}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
      <p className="font-bold text-gray-700">{title || 'No results found'}</p>
      {message && <p className="mt-2 text-sm text-gray-500">{message}</p>}
    </div>
  );
}
