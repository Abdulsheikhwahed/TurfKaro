import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Flag, Loader2, Reply } from "lucide-react";
import Avatar from "@components/common/Avatar";
import {
  formatDuration,
  formatReviewTime,
  ratingTone,
} from "@utils/reviewStats";
import StarMeter from "./StarMeter";

const ReviewCard = ({ review, ownerName, onReply, onToggleFlag }) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [flagging, setFlagging] = useState(false);
  const textareaRef = useRef(null);

  const isReplied = Boolean(review.ownerReply);
  const tags = review.tags || [];
  const playerName = review.user?.name || "Player";
  const firstName = playerName.split(" ").filter(Boolean)[0] || "Player";
  const turfName = review.turf?.name || "our turf";
  const isPositive = Number(review.rating) >= 4;

  useEffect(() => {
    if (composerOpen) textareaRef.current?.focus();
  }, [composerOpen]);

  const quickTemplate = isPositive
    ? `Thank you for playing at ${turfName}, ${firstName}! Glad you enjoyed the experience — we look forward to hosting your next match.`
    : `Thanks for the honest feedback, ${firstName}. We're reviewing your notes about ${turfName} and will share an update with our team shortly.`;

  const handleSubmitReply = async () => {
    const text = draft.trim();
    if (!text) {
      toast.error("Enter a reply before posting");
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      await onReply(review.id, text);
      setComposerOpen(false);
      setDraft("");
      toast.success("Reply published to player review");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not publish your reply"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFlag = async () => {
    if (flagging) return;
    setFlagging(true);
    try {
      const updated = await onToggleFlag(review);
      const nowFlagged = updated ? updated.flagged : !review.flagged;
      toast.success(
        nowFlagged ? "Review flagged for follow-up" : "Flag resolved"
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update the flag");
    } finally {
      setFlagging(false);
    }
  };

  const metaLine = [
    review.turf?.name,
    review.sport,
    formatReviewTime(review.createdAt),
  ]
    .filter(Boolean)
    .join(" • ");

  // Replied reviews only keep the footer when they are flagged so the owner
  // can still resolve the flag.
  const showFooter = !isReplied || review.flagged;

  return (
    <article className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-2.5">
          <Avatar
            src={review.user?.avatar}
            name={playerName}
            className="h-10 w-10"
            shapeClass="rounded-md"
            textClassName="text-[13px]"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-sm font-semibold">{playerName}</h3>
              <span className="tk-mono rounded bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                Verified • #{review.ref}
              </span>
              {isReplied ? (
                <span className="rounded bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success">
                  Replied
                </span>
              ) : (
                <span className="rounded bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
                  Needs Reply
                </span>
              )}
              {review.flagged && (
                <span className="rounded border border-error bg-base-300/40 px-2 py-0.5 text-[11px] font-medium text-base-content">
                  Flagged
                </span>
              )}
            </div>
            <p className="tk-mono mt-1 text-[11px] text-base-content/55">
              {metaLine}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:pl-2">
          <StarMeter
            value={review.rating}
            size={16}
            tone={ratingTone(review.rating)}
          />
          <span className="tk-mono text-xs font-medium tabular-nums">
            {Number(review.rating).toFixed(1)}
          </span>
        </div>
      </div>

      <p className="max-w-prose whitespace-pre-line text-[13px] leading-relaxed text-base-content/90">
        {review.comment}
      </p>

      {isReplied && (
        <div className="flex flex-col gap-1 rounded border border-base-content/10 bg-base-100/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary">
              Owner Reply • {ownerName}
            </span>
            <span className="tk-mono text-[11px] text-base-content/50">
              {review.replyDelayMs != null
                ? `Replied in ${formatDuration(review.replyDelayMs)}`
                : "Replied"}
            </span>
          </div>
          <p className="max-w-prose whitespace-pre-line text-[13px] leading-relaxed text-base-content/75">
            {review.ownerReply}
          </p>
        </div>
      )}

      {showFooter && (
        <div className="flex flex-col gap-2 border-t border-base-content/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {!isReplied &&
              tags.map((tag, index) => {
                const issueTag = Number(review.rating) <= 3 && index === 0;
                return (
                  <span
                    key={tag}
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                      issueTag
                        ? "border-error/70 bg-base-300/40 text-base-content"
                        : "border-base-content/10 bg-base-300/40 text-base-content/60"
                    }`}
                  >
                    {tag}
                  </span>
                );
              })}
          </div>

          <div className="flex items-center justify-end gap-2 sm:ml-auto">
            <button
              type="button"
              onClick={handleToggleFlag}
              disabled={flagging}
              className={`inline-flex items-center gap-1.5 rounded border border-base-content/15 px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                review.flagged
                  ? "text-base-content hover:border-error"
                  : "text-base-content/65 hover:border-primary hover:text-base-content"
              }`}
            >
              {flagging ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Flag
                  size={14}
                  className={review.flagged ? "fill-current text-error" : ""}
                />
              )}
              {review.flagged ? "Resolve Flag" : "Flag"}
            </button>

            {!isReplied && (
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-content transition hover:brightness-95"
              >
                <Reply size={14} />
                Reply to {firstName}
              </button>
            )}
          </div>
        </div>
      )}

      {!isReplied && composerOpen && (
        <div className="flex flex-col gap-2 rounded border border-base-content/10 bg-base-100/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary">
              Draft Owner Response
            </span>
            <button
              type="button"
              onClick={() => {
                setDraft(quickTemplate);
                textareaRef.current?.focus();
              }}
              className="text-[11px] font-medium text-base-content/55 underline transition hover:text-primary"
            >
              Use Quick Template
            </button>
          </div>
          <textarea
            ref={textareaRef}
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={
              Number(review.rating) <= 3
                ? "Acknowledge the issue and share your fix timeline..."
                : "Write a helpful, professional response..."
            }
            className="w-full resize-none rounded border border-base-content/15 bg-base-200 px-3 py-2 text-[13px] text-base-content outline-none transition placeholder:text-base-content/40 focus:border-primary"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setComposerOpen(false);
                setDraft("");
              }}
              disabled={submitting}
              className="rounded border border-base-content/15 px-3 py-1.5 text-xs font-semibold text-base-content/65 transition hover:text-base-content disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmitReply}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-1.5 text-xs font-semibold text-primary-content transition hover:brightness-95 disabled:opacity-60"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              Post Reply
            </button>
          </div>
        </div>
      )}
    </article>
  );
};

export default ReviewCard;
