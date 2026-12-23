interface PagePlaceholderProps {
  title: string;
  description?: string;
}

export default function PagePlaceholder({
  title,
  description = 'This page is coming soon.',
}: PagePlaceholderProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-[#fffbf7] px-5 py-20 text-center">
      <p className="eyebrow">CaterPro</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-gray-900">{title}</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-500">{description}</p>
    </main>
  );
}
