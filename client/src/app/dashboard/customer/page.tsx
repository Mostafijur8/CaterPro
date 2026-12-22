import Link from 'next/link';
import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import BecomeManager from './BecomeManager';

type BookingStatus = 'Pending' | 'Confirmed' | 'Completed';

interface RecentBooking {
  id: string;
  packageName: string;
  eventDate: string;
  guests: number;
  amount: string;
  status: BookingStatus;
}

const stats: {
  label: string;
  value: string;
  hint: string;
  icon: DashboardIconName;
  iconClassName: string;
}[] = [
  {
    label: 'Total Bookings',
    value: '12',
    hint: 'All-time bookings',
    icon: 'calendar',
    iconClassName: 'bg-orange-50 text-orange-600',
  },
  {
    label: 'Pending Requests',
    value: '2',
    hint: 'Awaiting confirmation',
    icon: 'clock',
    iconClassName: 'bg-amber-50 text-amber-600',
  },
  {
    label: 'Confirmed Bookings',
    value: '4',
    hint: 'Upcoming events',
    icon: 'checkCircle',
    iconClassName: 'bg-blue-50 text-blue-600',
  },
  {
    label: 'Completed Events',
    value: '6',
    hint: 'Successfully delivered',
    icon: 'flag',
    iconClassName: 'bg-emerald-50 text-emerald-600',
  },
  {
    label: 'Total Amount Paid',
    value: '৳1,52,000',
    hint: 'Lifetime payments',
    icon: 'wallet',
    iconClassName: 'bg-purple-50 text-purple-600',
  },
];

const recentBookings: RecentBooking[] = [
  {
    id: 'BK-1042',
    packageName: 'Royal Wedding Feast',
    eventDate: 'Dec 28, 2026',
    guests: 100,
    amount: '৳1,25,000',
    status: 'Confirmed',
  },
  {
    id: 'BK-1045',
    packageName: 'Classic Family Gathering',
    eventDate: 'Jan 08, 2027',
    guests: 50,
    amount: '৳22,500',
    status: 'Pending',
  },
  {
    id: 'BK-1038',
    packageName: 'Executive Corporate Lunch',
    eventDate: 'Dec 05, 2026',
    guests: 50,
    amount: '৳42,500',
    status: 'Pending',
  },
  {
    id: 'BK-1031',
    packageName: 'Colorful Birthday Bash',
    eventDate: 'Nov 20, 2026',
    guests: 30,
    amount: '৳19,500',
    status: 'Completed',
  },
  {
    id: 'BK-1027',
    packageName: 'Garden Outdoor Grill',
    eventDate: 'Nov 12, 2026',
    guests: 60,
    amount: '৳57,000',
    status: 'Completed',
  },
];

const STATUS_STYLES: Record<BookingStatus, string> = {
  Pending: 'bg-amber-100 text-amber-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  Completed: 'bg-emerald-100 text-emerald-700',
};

export default async function CustomerDashboardPage() {
  const session = await requireDashboardRole('CUSTOMER');
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-5 rounded-2xl bg-gradient-to-r from-orange-600 to-orange-500 p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-sm font-medium text-orange-100">Customer Dashboard</p>
          <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {firstName}!</h2>
          <p className="mt-2 max-w-xl text-sm text-orange-50">
            Track your catering bookings, payments, and upcoming events from one place.
          </p>
        </div>

        <Link
          href="/packages"
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-orange-700 shadow-sm transition hover:bg-orange-50"
        >
          Browse Packages
        </Link>
      </section>

      <BecomeManager />

      <section aria-label="Booking summary">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 ${
                index === stats.length - 1 ? 'col-span-2 xl:col-span-1' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2 sm:items-center sm:gap-3">
                <p className="text-xs font-medium leading-snug text-gray-500 sm:text-sm">
                  {stat.label}
                </p>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${stat.iconClassName}`}
                >
                  <DashboardIcon name={stat.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
              </div>
              <p className="mt-3 text-xl font-bold text-gray-900 sm:text-2xl">{stat.value}</p>
              <p className="mt-1 text-xs text-gray-400">{stat.hint}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Recent Bookings</h3>
            <p className="text-sm text-gray-500">
              Your latest booking requests and their current status.
            </p>
          </div>
          <Link
            href="/dashboard/customer/bookings"
            className="w-fit text-sm font-semibold text-orange-600 transition hover:text-orange-700"
          >
            View all bookings
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/70 text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-3">Booking</th>
                <th className="px-5 py-3">Event Date</th>
                <th className="px-5 py-3">Guests</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentBookings.map((booking) => (
                <tr key={booking.id} className="transition hover:bg-gray-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900">{booking.packageName}</p>
                    <p className="mt-0.5 text-xs text-gray-400">#{booking.id}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                    {booking.eventDate}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                    {booking.guests} guests
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                    {booking.amount}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[booking.status]}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
