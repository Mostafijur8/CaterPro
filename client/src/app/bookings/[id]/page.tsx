import PagePlaceholder from '@/app/components/PagePlaceholder';

export default async function BookingDetailsPage({
  params,
}: PageProps<'/bookings/[id]'>) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Booking / Quotation Details"
      description={`Booking and quotation details for reference #${id} will appear here.`}
    />
  );
}
