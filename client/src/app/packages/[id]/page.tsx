'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

interface CateringPackage {
  _id: string;
  name: string;
  description: string;
  category: string;
  pricePerPerson: number;
  minGuests: number;
  images: string[];
  menuItems?: string[];
  additionalInfo?: string;
  manager?: {
    name: string;
    email: string;
    phone?: string;
  };
}

interface PendingBooking {
  _id?: string;
  packageId?: string | { _id?: string };
  packageSnapshot?: { name?: string };
}

function getBookingPackageId(booking: PendingBooking): string {
  if (typeof booking.packageId === 'string') return booking.packageId;
  return booking.packageId?._id ?? '';
}

interface PackageResponse {
  success: boolean;
  data: CateringPackage;
  message?: string;
}

interface ReviewRecord {
  _id: string;
  rating: number;
  comment: string;
  userId?: { name: string; image?: string };
  createdAt?: string;
}

const FALLBACK_PACKAGE_IMAGE = '/images/hero-dish.jpg';
const MIN_EVENT_DATE = new Date(Date.now() + 86400000).toISOString().split('T')[0];

export default function PackageDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const confirm = useConfirm();

  const [item, setItem] = useState<CateringPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [booking, setBooking] = useState({
    eventType: '',
    eventDate: '',
    eventLocation: '',
    guestCount: '',
    specialRequirements: '',
  });
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, reviewCount: 0 });
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(null);
  const [pendingChecking, setPendingChecking] = useState(false);
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const loadPendingBooking = async () => {
      setPendingChecking(true);
      try {
        const response = await fetch('/api/bookings/my-bookings?status=Pending&limit=100', {
          credentials: 'include',
          cache: 'no-store',
        });
        const result = await response.json().catch(() => null);
        if (
          !cancelled &&
          response.ok &&
          result?.success &&
          Array.isArray(result.data)
        ) {
          const matchingBooking = (result.data as PendingBooking[]).find(
            (booking) => getBookingPackageId(booking) === id,
          );
          setPendingBooking(matchingBooking ?? null);
        }
      } catch {
        // If the check fails, server-side enforcement still blocks duplicate bookings.
      } finally {
        if (!cancelled) setPendingChecking(false);
      }
    };

    void loadPendingBooking();
    return () => {
      cancelled = true;
    };
  }, [userId, id]);

  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        if (!apiUrl) {
          throw new Error('API URL is not configured');
        }

        const response = await fetch(`${apiUrl}/api/packages/${id}`);

        if (!response.ok) {
          throw new Error(response.status === 404 ? 'Package not found' : 'Failed to load package');
        }

        const result: PackageResponse = await response.json();

        if (!result.success) {
          throw new Error(result.message || 'Something went wrong');
        }

        setItem(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchPackage();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    void fetch(`/api/packages/${id}/reviews`, { credentials: 'include', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (result.success) {
          setReviews(result.data);
          setReviewSummary(result.summary || { averageRating: 0, reviewCount: 0 });
        }
      })
      .catch(() => undefined);
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
        <div className="container-page" aria-label="Loading package details">
          <div className="h-4 w-36 animate-pulse rounded bg-gray-200" />
          <div className="card mt-6 grid gap-8 p-6 md:grid-cols-2 md:p-8">
            <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-gray-100" />
            <div className="space-y-4">
              <div className="h-6 w-24 animate-pulse rounded-full bg-gray-100" />
              <div className="h-8 w-3/4 animate-pulse rounded bg-gray-100" />
              <div className="h-20 w-full animate-pulse rounded bg-gray-100" />
              <div className="h-28 w-full animate-pulse rounded-xl bg-gray-100" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-gray-100" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-[#fffbf7] px-5 py-16 text-center">
        <p className="eyebrow">CaterPro</p>
        <h1 className="text-2xl font-bold text-gray-900">Package Not Found</h1>
        <p className="max-w-md text-sm text-gray-500">{error || 'This package is no longer available.'}</p>
        <Link href="/packages" className="btn btn-primary">
          Back to Packages
        </Link>
      </main>
    );
  }

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBookingError('');
    setBookingSuccess('');

    const guestCount = Number(booking.guestCount);
    if (!Number.isInteger(guestCount) || guestCount < item.minGuests) {
      setBookingError(`Minimum ${item.minGuests} guests are required.`);
      return;
    }

    const eventDate = new Date(`${booking.eventDate}T12:00:00`);
    if (Number.isNaN(eventDate.getTime()) || eventDate.getTime() <= Date.now()) {
      setBookingError('Event date must be in the future.');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: item._id,
          eventType: booking.eventType.trim(),
          eventDate: eventDate.toISOString(),
          eventLocation: booking.eventLocation.trim(),
          guestCount,
          specialRequirements: booking.specialRequirements.trim(),
        }),
      });
      const result = await response.json().catch(() => null);

      if (response.status === 401) {
        router.push(`/login?redirect=${encodeURIComponent(`/packages/${item._id}`)}`);
        return;
      }

      if (response.status === 409) {
        setPendingBooking((current) => current ?? ({} as PendingBooking));
      }

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || 'Could not create booking.');
      }

      setBookingSuccess('Booking submitted successfully. Payment will be available after confirmation.');
      setPendingBooking(result.data as PendingBooking);
      setBookingOpen(false);
      setBooking({
        eventType: '',
        eventDate: '',
        eventLocation: '',
        guestCount: '',
        specialRequirements: '',
      });
    } catch (bookingError) {
      setBookingError(
        bookingError instanceof Error ? bookingError.message : 'Could not create booking.',
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReviewLoading(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const response = await fetch(`/api/reviews`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: item._id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || 'Could not submit review');
      }
      setReviews((current) => [result.data, ...current]);
      setReviewSummary((current) => ({
        averageRating:
          (current.averageRating * current.reviewCount + reviewRating) /
          (current.reviewCount + 1),
        reviewCount: current.reviewCount + 1,
      }));
      setReviewComment('');
      setReviewSuccess('Review submitted successfully.');
    } catch (submitError) {
      setReviewError(submitError instanceof Error ? submitError.message : 'Could not submit review');
    } finally {
      setReviewLoading(false);
    }
  };

  const updateReview = async (review: ReviewRecord) => {
    const comment = window.prompt('Update your review:', review.comment);
    if (!comment?.trim()) return;
    try {
      const response = await fetch(`/api/reviews/${review._id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: comment.trim(), rating: review.rating }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not update review');
      setReviews((current) => current.map((reviewItem) => (reviewItem._id === review._id ? result.data : reviewItem)));
      setReviewSuccess('Review updated successfully.');
    } catch (updateError) {
      setReviewError(updateError instanceof Error ? updateError.message : 'Could not update review');
    }
  };

  const deleteReview = async (review: ReviewRecord) => {
    const confirmed = await confirm({
      title: 'Delete your review?',
      message: 'Your review will be permanently removed from this package.',
      confirmLabel: 'Delete review',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      const response = await fetch(`/api/reviews/${review._id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not delete review');
      setReviews((current) => current.filter((reviewItem) => reviewItem._id !== review._id));
      setReviewSummary((current) => ({
        averageRating: current.reviewCount <= 1 ? 0 : current.averageRating,
        reviewCount: Math.max(0, current.reviewCount - 1),
      }));
      setReviewSuccess('Review deleted successfully.');
    } catch (deleteError) {
      setReviewError(deleteError instanceof Error ? deleteError.message : 'Could not delete review');
    }
  };

  return (
    <main className="min-h-screen bg-[#fffbf7] px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/packages" className="text-sm font-semibold text-orange-700 transition-colors hover:text-orange-800">
          ← Back to Packages
        </Link>

        <section className="card mt-6 grid gap-8 p-5 sm:p-8 md:grid-cols-2">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-orange-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.images?.[0] || FALLBACK_PACKAGE_IMAGE}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
              {item.category}
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">{item.name}</h1>

            <p className="mt-4 leading-7 text-gray-600">{item.description}</p>

            {item.menuItems && item.menuItems.length > 0 && (
              <div className="mt-7">
                <h2 className="text-lg font-bold text-gray-900">Included Menu Items</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {item.menuItems.map((menuItem) => (
                    <li key={menuItem} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      {menuItem}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.additionalInfo && (
              <div className="mt-7">
                <h2 className="text-lg font-bold text-gray-900">Additional Information</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-600">
                  {item.additionalInfo}
                </p>
              </div>
            )}

            {item.manager && (
              <div className="mt-7 rounded-xl border border-gray-200 p-4">
                <h2 className="font-bold text-gray-900">Catering Manager</h2>
                <p className="mt-1.5 text-sm font-semibold text-gray-800">{item.manager.name}</p>
                <p className="text-sm text-gray-500">{item.manager.email}</p>
                {item.manager.phone && <p className="text-sm text-gray-500">{item.manager.phone}</p>}
              </div>
            )}

            <div className="mt-7 rounded-xl bg-orange-50 p-5">
              <p className="text-sm text-gray-600">Price Per Person</p>
              <p className="mt-1 text-3xl font-bold text-orange-700">৳{item.pricePerPerson}</p>
              <p className="mt-2 text-sm text-gray-600">Minimum Guests: {item.minGuests}</p>
            </div>

            {bookingSuccess && (
              <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                {bookingSuccess}
              </p>
            )}

            {pendingBooking ? (
              <>
                <button
                  type="button"
                  aria-disabled="true"
                  title="Booking is locked until the manager confirms your pending booking."
                  onClick={(event) => event.preventDefault()}
                  className="btn btn-primary mt-6 w-full cursor-not-allowed opacity-60"
                >
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="m5.6 5.6 12.8 12.8" />
                  </svg>
                  Booking Locked
                </button>
                <p
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 sm:text-sm"
                >
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="m5.6 5.6 12.8 12.8" />
                  </svg>
                  <span>
                    You already have a pending booking for this package waiting for manager
                    confirmation. You can book this package again once the manager confirms the
                    current booking. Other packages are still available to book.{' '}
                    <Link
                      href="/dashboard/customer/bookings"
                      className="font-semibold text-amber-900 underline underline-offset-2 transition hover:text-orange-700"
                    >
                      View my bookings
                    </Link>
                  </span>
                </p>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setBookingOpen(true)}
                disabled={pendingChecking}
                className="btn btn-primary mt-6 w-full"
              >
                {pendingChecking ? 'Checking booking status...' : 'Book This Package'}
              </button>
            )}
          </div>
        </section>

        <section className="card mt-6 p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-gray-900">Customer Reviews</h2>
            <p className="text-sm font-semibold text-orange-700">
              ★ {reviewSummary.averageRating.toFixed(1)} ({reviewSummary.reviewCount})
            </p>
          </div>

          {reviewError && (
            <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {reviewError}
            </p>
          )}
          {reviewSuccess && (
            <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              {reviewSuccess}
            </p>
          )}

          <form onSubmit={submitReview} className="mt-5 rounded-xl border border-gray-200 p-4">
            <label className="text-sm font-semibold text-gray-700">
              Rating
              <select
                value={reviewRating}
                onChange={(event) => setReviewRating(Number(event.target.value))}
                className="input ml-3 inline-block h-10 w-auto"
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>
                    {rating} Star{rating > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </label>
            <textarea
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              required
              minLength={2}
              maxLength={2000}
              rows={3}
              placeholder="Share your experience..."
              className="input mt-3 h-auto w-full py-2.5"
            />
            <button type="submit" disabled={reviewLoading} className="btn btn-primary btn-sm mt-3">
              {reviewLoading ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>

          <div className="mt-5 space-y-3">
            {reviews.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                No reviews yet. Be the first to share your experience.
              </p>
            ) : (
              reviews.map((review) => (
                <article key={review._id} className="rounded-xl border border-gray-200 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-gray-900">{review.userId?.name || 'Customer'}</p>
                    <p className="text-sm font-bold text-orange-700">★ {review.rating}</p>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{review.comment}</p>
                  {session?.user?.name === review.userId?.name && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void updateReview(review)}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteReview(review)}
                        className="btn btn-danger btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-form-title"
          onClick={() => {
            if (!bookingLoading) setBookingOpen(false);
          }}
        >
          <form
            onSubmit={submitBooking}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="booking-form-title" className="text-lg font-bold text-gray-900">
                  Book {item.name}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Estimated amount: ৳
                  {(item.pricePerPerson * Math.max(Number(booking.guestCount) || item.minGuests, item.minGuests)).toLocaleString('en-BD')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="btn btn-ghost btn-sm"
              >
                Close
              </button>
            </div>

            {bookingError && (
              <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {bookingError}
              </p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-gray-700">
                Event Type
                <input
                  value={booking.eventType}
                  onChange={(event) => setBooking({ ...booking, eventType: event.target.value })}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Wedding, Birthday..."
                  className="input mt-1.5 font-normal"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Event Date
                <input
                  type="date"
                  value={booking.eventDate}
                  onChange={(event) => setBooking({ ...booking, eventDate: event.target.value })}
                  required
                  min={MIN_EVENT_DATE}
                  className="input mt-1.5 font-normal"
                />
              </label>
            </div>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Event Location
              <input
                value={booking.eventLocation}
                onChange={(event) => setBooking({ ...booking, eventLocation: event.target.value })}
                required
                minLength={2}
                maxLength={255}
                placeholder="Venue or address"
                className="input mt-1.5 font-normal"
              />
            </label>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Number of Guests
              <input
                type="number"
                value={booking.guestCount}
                onChange={(event) => setBooking({ ...booking, guestCount: event.target.value })}
                required
                min={item.minGuests}
                className="input mt-1.5 font-normal"
              />
              <span className="mt-1 block text-xs text-gray-400">Minimum {item.minGuests} guests</span>
            </label>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Special Requirements
              <textarea
                value={booking.specialRequirements}
                onChange={(event) => setBooking({ ...booking, specialRequirements: event.target.value })}
                maxLength={2000}
                rows={4}
                placeholder="Dietary requirements or setup requests"
                className="input mt-1.5 h-auto w-full py-2.5 font-normal"
              />
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button type="submit" disabled={bookingLoading} className="btn btn-primary">
                {bookingLoading ? 'Submitting...' : 'Submit Booking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
