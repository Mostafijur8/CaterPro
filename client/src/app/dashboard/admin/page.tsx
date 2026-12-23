import DashboardIcon, { type DashboardIconName } from '@/app/components/dashboard/icons';
import {
  AreaChart,
  DonutChart,
  formatCompactNumber,
} from '@/app/components/dashboard/DashboardCharts';
import { requireDashboardRole } from '@/app/lib/dashboard-auth';
import { headers } from 'next/headers';

interface AdminDashboardStats {
  users: {
    customers: number;
    managers: number;
  };
  packages: {
    total: number;
  };
  bookings: {
    total: number;
    completed: number;
  };
  payments: {
    totalRevenue: number;
  };
}

async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error('API URL is not configured');
  }

  const requestHeaders = await headers();
  const cookie = requestHeaders.get('cookie');
  const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/admin/dashboard/stats`, {
    cache: 'no-store',
    headers: cookie ? { cookie } : undefined,
  });

  if (!response.ok) {
    throw new Error(`Failed to load admin dashboard statistics (${response.status})`);
  }

  const result = (await response.json()) as {
    success: boolean;
    data: AdminDashboardStats;
  };

  if (!result.success) {
    throw new Error('Failed to load admin dashboard statistics');
  }

  return result.data;
}

interface AdminRevenue {
  totalRevenue: number;
  totalPaidTransactions: number;
  monthly: Array<{ month: string; revenue: number; transactions: number }>;
  byMethod: Array<{ paymentMethod: string; revenue: number; transactions: number }>;
}

async function getAdminRevenue(): Promise<AdminRevenue> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('API URL is not configured');
  const requestHeaders = await headers();
  const cookie = requestHeaders.get('cookie');
  const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/admin/dashboard/revenue`, {
    cache: 'no-store',
    headers: cookie ? { cookie } : undefined,
  });
  if (!response.ok) throw new Error('Failed to load revenue analytics');
  const result = (await response.json()) as { success: boolean; data: AdminRevenue };
  if (!result.success) throw new Error('Failed to load revenue analytics');
  return result.data;
}

const formatRevenue = (value: number) =>
  new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 0,
  }).format(value);

export default async function AdminDashboardPage() {
  const session = await requireDashboardRole('ADMIN');
  const firstName = session.user.name.trim().split(/\s+/)[0] || 'Admin';

  let stats: AdminDashboardStats | null = null;
  let revenue: AdminRevenue | null = null;
  let loadError: string | null = null;

  try {
    [stats, revenue] = await Promise.all([getAdminDashboardStats(), getAdminRevenue()]);
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Failed to load admin dashboard statistics';
  }

  const cards: {
    label: string;
    value: string;
    hint: string;
    icon: DashboardIconName;
    iconClassName: string;
  }[] = stats
    ? [
        {
          label: 'Registered Customers',
          value: stats.users.customers.toLocaleString('en-BD'),
          hint: 'Customer accounts',
          icon: 'users',
          iconClassName: 'bg-blue-50 text-blue-600',
        },
        {
          label: 'Catering Managers',
          value: stats.users.managers.toLocaleString('en-BD'),
          hint: 'Manager accounts',
          icon: 'user',
          iconClassName: 'bg-orange-50 text-orange-600',
        },
        {
          label: 'Catering Packages',
          value: stats.packages.total.toLocaleString('en-BD'),
          hint: 'Published and inactive',
          icon: 'box',
          iconClassName: 'bg-purple-50 text-purple-600',
        },
        {
          label: 'Total Bookings',
          value: stats.bookings.total.toLocaleString('en-BD'),
          hint: 'All booking requests',
          icon: 'calendar',
          iconClassName: 'bg-amber-50 text-amber-600',
        },
        {
          label: 'Completed Events',
          value: stats.bookings.completed.toLocaleString('en-BD'),
          hint: 'Successfully delivered',
          icon: 'flag',
          iconClassName: 'bg-emerald-50 text-emerald-600',
        },
        {
          label: 'Revenue Received',
          value: formatRevenue(stats.payments.totalRevenue),
          hint: 'Paid transactions',
          icon: 'wallet',
          iconClassName: 'bg-rose-50 text-rose-600',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-orange-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-sm font-medium text-orange-100">Admin Dashboard</p>
        <h2 className="mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {firstName}!</h2>
        <p className="mt-2 max-w-xl text-sm text-orange-50">
          Oversee users, catering managers, packages, bookings, and revenue from one place.
        </p>
      </section>

      {loadError ? (
        <section
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          <p className="font-semibold">Unable to load dashboard statistics</p>
          <p className="mt-1">{loadError}</p>
        </section>
      ) : (
        <section aria-label="Platform summary">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-start justify-between gap-2 sm:items-center sm:gap-3">
                  <p className="text-xs font-medium leading-snug text-gray-500 sm:text-sm">
                    {card.label}
                  </p>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 sm:rounded-xl ${card.iconClassName}`}
                  >
                    <DashboardIcon name={card.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                </div>
                <p className="mt-3 text-xl font-bold text-gray-900 sm:text-2xl">{card.value}</p>
                <p className="mt-1 text-xs text-gray-400">{card.hint}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats && revenue && (
        <section className="grid gap-4 lg:grid-cols-2" aria-label="Platform analytics">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Monthly Revenue</h3>
                <p className="text-sm text-gray-500">Paid transactions grouped by month.</p>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-600">
                Area chart
              </span>
            </div>
            <AreaChart
              data={revenue.monthly.map((row) => ({ label: row.month, value: row.revenue }))}
              formatValue={(value) => `৳${value.toLocaleString('en-BD')}`}
              compactValue={(value) => `৳${formatCompactNumber(value)}`}
              emptyMessage="No paid revenue to visualize yet."
              ariaLabel="Monthly revenue area chart"
              gradientId="admin-monthly-revenue"
            />
          </div>
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Revenue by Payment Method</h3>
                <p className="text-sm text-gray-500">Paid revenue split by gateway / method.</p>
              </div>
              <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-600">
                Donut chart
              </span>
            </div>
            <DonutChart
              data={revenue.byMethod.map((row) => ({
                label: row.paymentMethod || 'Unknown',
                value: row.revenue,
              }))}
              formatValue={(value) => `৳${value.toLocaleString('en-BD')}`}
              compactValue={(value) => `৳${formatCompactNumber(value)}`}
              centerLabel="Total revenue"
              emptyMessage="No payment method data yet."
              ariaLabel="Revenue by payment method donut chart"
            />
          </div>
        </section>
      )}
    </div>
  );
}
