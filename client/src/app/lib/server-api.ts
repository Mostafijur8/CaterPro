import { cache } from 'react';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: PaginationMeta;
  summary?: {
    averageRating: number;
    reviewCount: number;
  };
}

export interface PackageSummary {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems?: string[];
  additionalInfo?: string;
  isActive?: boolean;
}

export interface PackageDetail extends PackageSummary {
  manager?: {
    name: string;
    email: string;
    phone?: string;
  } | null;
  rating?: number;
  reviewCount?: number;
}

export interface CategorySummary {
  name: string;
  slug?: string;
  description: string;
  image: string;
  isActive?: boolean;
  packageCount?: number;
  activePackageCount?: number;
}

export interface ReviewRecord {
  _id: string;
  rating: number;
  comment: string;
  userId?: { name: string; image?: string };
  createdAt?: string;
}

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

function getApiBaseUrl() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

  if (!apiUrl) {
    throw new Error('API URL is not configured');
  }

  return apiUrl;
}

async function parseApiResponse<T>(response: Response): Promise<ApiEnvelope<T>> {
  const result = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !result?.success) {
    throw new ApiRequestError(
      result?.message || `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return result;
}

/**
 * Fetches public, cacheable catalog data (packages, categories, reviews).
 * Never use this for user-specific or private data.
 */
export async function fetchPublicApi<T>(
  path: string,
  options: { revalidate?: number; tags?: string[] } = {},
): Promise<ApiEnvelope<T>> {
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: {
      revalidate: options.revalidate ?? 60,
      ...(options.tags ? { tags: options.tags } : {}),
    },
  });

  return parseApiResponse<T>(response);
}

/**
 * Fetches authenticated, request-time data. Always no-store so private
 * user, booking, and payment data is never cached across requests.
 */
export async function fetchPrivateApi<T>(
  path: string,
  cookie?: string | null,
): Promise<ApiEnvelope<T>> {
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(cookie ? { cookie } : {}),
    },
  });

  return parseApiResponse<T>(response);
}

export const getFeaturedPackages = cache(() =>
  fetchPublicApi<PackageSummary[]>('/api/packages?limit=6&sort=default', {
    revalidate: 60,
    tags: ['packages'],
  }),
);

export const getPublicPackages = cache(() =>
  fetchPublicApi<PackageSummary[]>('/api/packages', {
    revalidate: 60,
    tags: ['packages'],
  }),
);

export const getPublicCategories = cache(() =>
  fetchPublicApi<CategorySummary[]>('/api/categories', {
    revalidate: 60,
    tags: ['categories'],
  }),
);

export const getPublicPackage = cache((id: string) =>
  fetchPublicApi<PackageDetail>(`/api/packages/${encodeURIComponent(id)}`, {
    revalidate: 120,
    tags: ['packages', `package:${id}`],
  }),
);

export const getPackageReviews = cache((id: string) =>
  fetchPublicApi<ReviewRecord[]>(`/api/packages/${encodeURIComponent(id)}/reviews`, {
    revalidate: 60,
    tags: [`package-reviews:${id}`],
  }),
);
