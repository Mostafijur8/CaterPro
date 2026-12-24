'use client';

import { type FormEvent, useState } from 'react';
import { authClient } from '@/app/lib/auth-client';
import { useConfirm } from '@/app/components/dashboard/ConfirmProvider';

export interface ReviewRecord {
  _id: string;
  rating: number;
  comment: string;
  userId?: { name: string; image?: string };
  createdAt?: string;
}

export interface ReviewSummary {
  averageRating: number;
  reviewCount: number;
}

export default function ReviewsSection({
  packageId,
  initialReviews,
  initialSummary,
}: {
  packageId: string;
  initialReviews: ReviewRecord[];
  initialSummary: ReviewSummary;
}) {
  const confirm = useConfirm();
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary>(initialSummary);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const { data: session } = authClient.useSession();

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setReviewLoading(true);
    setReviewError('');
    setReviewSuccess('');

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId,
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
  );
}
