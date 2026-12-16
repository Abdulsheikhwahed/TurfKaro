import { useEffect, useState } from "react";
import { Star, X } from "lucide-react";

const WriteReview = ({
  rating,
  review,
  isSubmitting,
  onClose,
  onRatingChange,
  onReviewChange,
  onSubmit,
}) => {
  const [ratingError, setRatingError] = useState(false);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape" && !isSubmitting) onClose?.();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isSubmitting, onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Check if a rating has been selected
    if (rating === 0) {
      setRatingError(true);
      return;
    }
    setRatingError(false);
    onSubmit();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="write-review-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose?.();
      }}
    >
      <div className="my-auto w-full max-w-md rounded-2xl border border-tk-border bg-tk-surface p-6 text-tk-text shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2
              id="write-review-title"
              className="font-display text-xl font-semibold text-tk-text"
            >
              Rate this arena
            </h2>
            <p className="mt-1 text-sm text-tk-muted">
              How was your game? Your feedback helps other players.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close review form"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-tk-border text-tk-text transition hover:border-tk-accent hover:text-tk-accent disabled:opacity-60"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-tk-muted">
              Rating
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    onRatingChange(star);
                    setRatingError(false);
                  }}
                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                  className="rounded p-0.5 transition hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${
                      star <= rating
                        ? "fill-tk-accent text-tk-accent"
                        : "text-tk-border"
                    }`}
                  />
                </button>
              ))}
            </div>
            {ratingError && (
              <div className="mt-2 text-sm text-error">
                Please select a rating.
              </div>
            )}
          </div>
          <div className="mb-5">
            <label
              htmlFor="review"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-tk-muted"
            >
              Your Review
            </label>
            <textarea
              id="review"
              rows="4"
              className="w-full resize-none rounded-xl border border-tk-border bg-tk-surface-2 px-3.5 py-2.5 text-sm text-tk-text outline-none transition placeholder:text-tk-muted focus:border-tk-accent focus:ring-1 focus:ring-tk-accent"
              value={review}
              onChange={onReviewChange}
              placeholder="Share what you liked about the turf, pitch, lights..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-full border border-tk-border px-4 py-2 text-sm font-semibold text-tk-text transition hover:border-tk-accent disabled:opacity-60"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-tk-accent px-5 py-2 text-sm font-semibold text-tk-on-accent transition hover:brightness-95 disabled:opacity-60"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WriteReview;
