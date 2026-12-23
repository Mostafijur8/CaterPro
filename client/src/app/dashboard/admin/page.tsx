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
    <div className="space-y-3 sm:space-y-4">
      <section className="rounded-xl bg-orange-600 p-3 text-white shadow-sm sm:rounded-2xl sm:p-6">
        <p className="text-[11px] font-medium text-orange-100 sm:text-xs">Admin Dashboard</p>
        <h2 className="mt-0.5 text-base font-bold sm:mt-1 sm:text-xl">Welcome back, {firstName}!</h2>
        <p className="mt-1 max-w-xl text-[11px] text-orange-50 sm:mt-1.5 sm:text-sm">
          Oversee users, catering managers, packages, bookings, and revenue from one place.
        </p>
      </section>

      {loadError ? (
        <section
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 sm:p-5 sm:text-sm"
        >
          <p className="font-semibold">Unable to load dashboard statistics</p>
          <p className="mt-1">{loadError}</p>
        </section>
      ) : (
        <section aria-label="Platform summary">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {cards.map((card) => (
              <div
                key={card.label}
                className="min-w-0 rounded-xl border border-gray-200 bg-white p-2 shadow-sm sm:p-4"
              >
                <div className="flex items-start justify-between gap-1 sm:items-center sm:gap-2">
                  <p className="text-[10px] font-medium leading-tight text-gray-500 sm:text-xs">
                    {card.label}
                  </p>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-8 sm:w-8 sm:rounded-lg ${card.iconClassName}`}
                  >
                    <DashboardIcon name={card.icon} className="h-3 w-3 sm:h-4 sm:w-4" />
                  </span>
                </div>
                <p className="mt-1.5 break-words text-base font-bold leading-tight text-gray-900 sm:mt-2 sm:text-xl">{card.value}</p>
                <p className="mt-0.5 hidden text-[11px] text-gray-400 sm:block">{card.hint}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats && revenue && (
        <section className="grid gap-2 sm:gap-3 lg:grid-cols-2" aria-label="Platform analytics">
          <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
            <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
              <div>
                <h3 className="text-xs font-bold text-gray-900 sm:text-base">Monthly Revenue</h3>
                <p className="text-[10px] text-gray-500 sm:text-xs">Paid transactions grouped by month.</p>
              </div>
              <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 sm:inline-flex">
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
          <div className="min-w-0 rounded-xl border border-gray-200 bg-white p-2.5 shadow-sm sm:p-4">
            <div className="mb-2 flex flex-wrap items-start justify-between gap-1.5 sm:mb-3 sm:gap-2">
              <div>
                <h3 className="text-xs font-bold text-gray-900 sm:text-base">Revenue by Payment Method</h3>
                <p className="text-[10px] text-gray-500 sm:text-xs">Paid revenue split by gateway / method.</p>
              </div>
              <span className="hidden rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-600 sm:inline-flex">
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
