'use client';

import { type FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/lib/auth-client';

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

export default function PackageDetailsPage() {
  const params = useParams();
  const id = params.id as string;

  const [item, setItem] = useState<CateringPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();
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
  const { data: session } = authClient.useSession();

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
      <main className="flex min-h-screen items-center justify-center">
        Loading package details...
      </main>
    );
  }

  if (error || !item) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5">
        <h1 className="text-2xl font-bold">Package Not Found</h1>
        <p className="text-gray-600">{error}</p>
        <Link href="/packages" className="rounded-lg bg-orange-600 px-5 py-3 text-white">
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

      if (!response.ok || !result?.success) {
        throw new Error(result?.message || 'Could not create booking.');
      }

      setBookingSuccess('Booking submitted successfully. Payment will be available after confirmation.');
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
      setReviews((current) => current.map((item) => item._id === review._id ? result.data : item));
      setReviewSuccess('Review updated successfully.');
    } catch (updateError) {
      setReviewError(updateError instanceof Error ? updateError.message : 'Could not update review');
    }
  };

  const deleteReview = async (review: ReviewRecord) => {
    if (!window.confirm('Delete your review?')) return;
    try {
      const response = await fetch(`/api/reviews/${review._id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not delete review');
      setReviews((current) => current.filter((item) => item._id !== review._id));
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
    <main className="min-h-screen bg-gray-50 px-5 py-14">
      <div className="mx-auto max-w-6xl">
        <Link href="/packages" className="font-medium text-orange-600 hover:underline">
          ← Back to Packages
        </Link>

        <div className="mt-8 grid gap-10 rounded-2xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          <div>
            {item.images?.[0] ? (
              <img
                src={item.images[0]}
                alt={item.name}
                className="h-80 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="flex h-80 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                No Image Available
              </div>
            )}
          </div>

          <div>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-600">
              {item.category}
            </span>

            <h1 className="mt-5 text-3xl font-bold text-gray-900">{item.name}</h1>

            <p className="mt-5 leading-7 text-gray-600">{item.description}</p>

            {item.menuItems && item.menuItems.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-bold text-gray-900">Included Menu Items</h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {item.menuItems.map((menuItem) => (
                    <li key={menuItem} className="flex items-start gap-2 text-gray-600">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                      {menuItem}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {item.additionalInfo && (
              <div className="mt-8">
                <h2 className="text-xl font-bold text-gray-900">Additional Information</h2>
                <p className="mt-2 whitespace-pre-line leading-7 text-gray-600">
                  {item.additionalInfo}
                </p>
              </div>
            )}

            {item.manager && (
              <div className="mt-8 rounded-xl border border-gray-200 p-5">
                <h2 className="text-xl font-bold text-gray-900">Catering Manager</h2>
                <p className="mt-2 font-semibold text-gray-800">{item.manager.name}</p>
                <p className="text-sm text-gray-500">{item.manager.email}</p>
                {item.manager.phone && (
                  <p className="mt-1 text-sm text-gray-500">{item.manager.phone}</p>
                )}
              </div>
            )}

            <div className="mt-8 rounded-xl bg-orange-50 p-5">
              <p className="text-sm text-gray-600">Price Per Person</p>
              <p className="mt-1 text-3xl font-bold text-orange-600">৳{item.pricePerPerson}</p>

              <p className="mt-3 text-sm text-gray-600">Minimum Guests: {item.minGuests}</p>
            </div>

            {bookingSuccess && (
              <p className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                {bookingSuccess}
              </p>
            )}

            <button
              type="button"
              onClick={() => setBookingOpen(true)}
              className="mt-8 w-full rounded-xl bg-orange-600 px-6 py-4 font-semibold text-white transition hover:bg-orange-700"
            >
              Book This Package
            </button>
          </div>
        </div>
      </div>

      <section className="mx-auto mt-8 max-w-6xl rounded-2xl bg-white p-6 shadow-sm md:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-gray-900">Customer Reviews</h2>
          <p className="text-sm font-semibold text-orange-600">
            ★ {reviewSummary.averageRating.toFixed(1)} ({reviewSummary.reviewCount})
          </p>
        </div>

        {reviewError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{reviewError}</p>}
        {reviewSuccess && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{reviewSuccess}</p>}

        <form onSubmit={submitReview} className="mt-5 rounded-xl border border-gray-200 p-4">
          <label className="text-sm font-semibold text-gray-700">Rating
            <select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))} className="ml-3 rounded-lg border border-gray-200 px-3 py-2">
              {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} Star{rating > 1 ? 's' : ''}</option>)}
            </select>
          </label>
          <textarea value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} required minLength={2} maxLength={2000} rows={3} placeholder="Share your experience..." className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />
          <button type="submit" disabled={reviewLoading} className="mt-3 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {reviewLoading ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>

        <div className="mt-5 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews yet.</p>
          ) : reviews.map((review) => (
            <article key={review._id} className="rounded-xl border border-gray-100 p-4">
              <div className="flex items-center justify-between"><p className="font-semibold text-gray-900">{review.userId?.name || 'Customer'}</p><p className="text-sm font-bold text-orange-600">★ {review.rating}</p></div>
              <p className="mt-2 text-sm text-gray-600">{review.comment}</p>
              {session?.user?.name === review.userId?.name && (
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => void updateReview(review)} className="rounded-lg border border-orange-200 px-3 py-1.5 text-xs font-semibold text-orange-700">Edit</button>
                  <button type="button" onClick={() => void deleteReview(review)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">Delete</button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-form-title"
        >
          <form
            onSubmit={submitBooking}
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
                className="text-sm font-semibold text-gray-500"
              >
                Close
              </button>
            </div>

            {bookingError && (
              <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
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
                  className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3"
                />
              </label>

              <label className="text-sm font-medium text-gray-700">
                Event Date
                <input
                  type="date"
                  value={booking.eventDate}
                  onChange={(event) => setBooking({ ...booking, eventDate: event.target.value })}
                  required
                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                  className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3"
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
                className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3"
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
                className="mt-1.5 h-10 w-full rounded-lg border border-gray-200 px-3"
              />
              <span className="mt-1 block text-xs text-gray-400">
                Minimum {item.minGuests} guests
              </span>
            </label>

            <label className="mt-4 block text-sm font-medium text-gray-700">
              Special Requirements
              <textarea
                value={booking.specialRequirements}
                onChange={(event) =>
                  setBooking({ ...booking, specialRequirements: event.target.value })
                }
                maxLength={2000}
                rows={4}
                placeholder="Dietary requirements or setup requests"
                className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2"
              />
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                disabled={bookingLoading}
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingLoading}
                className="rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {bookingLoading ? 'Submitting...' : 'Submit Booking'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
