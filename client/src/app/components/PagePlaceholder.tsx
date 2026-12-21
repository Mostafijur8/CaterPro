interface PagePlaceholderProps {
  title: string;
  description?: string;
}

export default function PagePlaceholder({
  title,
  description = 'This page is coming soon.',
}: PagePlaceholderProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-gray-50 px-5 py-20 text-center">
      <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-orange-600">
        CaterPro
      </p>
      <h1 className="text-4xl font-bold text-gray-900">{title}</h1>
      <p className="mt-4 max-w-md text-gray-500">{description}</p>
    </main>
  );
}
