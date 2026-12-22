import DashboardIcon from './icons';

interface DashboardPlaceholderProps {
  title: string;
  description: string;
}

export default function DashboardPlaceholder({ title, description }: DashboardPlaceholderProps) {
  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">{description}</p>
      </div>

      <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
          <DashboardIcon name="box" className="h-6 w-6" />
        </span>
        <h3 className="mt-4 text-lg font-semibold text-gray-900">{title}</h3>
        <p className="mt-2 max-w-md text-sm text-gray-500">
          This section is ready for the next step. Its features will be added once functionality is
          implemented.
        </p>
      </div>
    </>
  );
}
