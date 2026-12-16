import {
  Clock,
  ImageOff,
  MessageSquare,
  ThumbsUp,
} from "lucide-react";
import {
  formatDuration,
  ratingTone,
  replyRateTone,
  shortLocation,
} from "@utils/reviewStats";
import StarMeter from "./StarMeter";

const KPI_CARD =
  "flex h-full flex-col justify-between gap-2 rounded-md border border-t-2 border-base-content/10 bg-base-200 p-4";

const RATING_TEXT = {
  primary: "text-primary",
  warning: "text-warning",
  error: "text-error",
};

const RATE_TEXT = {
  success: "text-success",
  warning: "text-warning",
  error: "text-error",
};

const CHIP_NEUTRAL = "bg-base-300/60 text-base-content/60";
const CHIP_PRIMARY = "bg-primary/15 text-primary";

const pctLabel = (value) => `${Number((Number(value) || 0).toFixed(1))}%`;

const ReviewOverview = ({ stats, turfFilter, onSelectTurf, onShowAll }) => {
  const hasReviews = stats.total > 0;
  const pending = stats.pendingCount;
  const flagLabel =
    stats.flaggedCount > 0
      ? `${stats.flaggedCount} flagged for follow-up`
      : "No flagged reviews";

  return (
    <>
      {/* Four KPI summary cards */}
      <section
        aria-label="Review KPIs"
        className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* KPI 1: Overall rating */}
        <article className={`${KPI_CARD} border-t-primary`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Overall Rating
            </span>
            <span
              className={`tk-mono rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                stats.deltaValue != null ? CHIP_PRIMARY : CHIP_NEUTRAL
              }`}
            >
              {stats.deltaLabel}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="flex items-baseline gap-1">
              <p className="tk-head text-[28px] font-semibold leading-[34px] tracking-tight tabular-nums">
                {hasReviews ? stats.overallRating.toFixed(1) : "—"}
              </p>
              <span className="tk-mono text-xs text-base-content/55 tabular-nums">
                / 5.0
              </span>
            </div>
            <StarMeter value={stats.overallRating} size={16} tone="primary" />
          </div>
          <p className="text-[13px] text-base-content/60 tabular-nums">
            {stats.total} verified match{" "}
            {stats.total === 1 ? "review" : "reviews"}
          </p>
        </article>

        {/* KPI 2: Response rate */}
        <article className={`${KPI_CARD} border-t-secondary`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Response Rate
            </span>
            <span className={`tk-mono rounded px-1.5 py-0.5 text-[11px] font-semibold ${CHIP_PRIMARY}`}>
              {stats.repliedCount} replied
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="tk-head text-[28px] font-semibold leading-[34px] tracking-tight tabular-nums">
              {pctLabel(stats.responseRate)}
            </p>
            <MessageSquare size={22} className="text-secondary" />
          </div>
          <p className="text-[13px] text-base-content/60 tabular-nums">
            {stats.repliedCount > 0
              ? `Avg. reply time: ${formatDuration(stats.avgReplyMs)}`
              : "No replies yet"}
          </p>
        </article>

        {/* KPI 3: Pending replies */}
        <article
          className={`${KPI_CARD} ${
            pending > 0 ? "border-t-warning" : "border-t-success"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Pending Replies
            </span>
            <span
              className={`tk-mono rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                pending > 0
                  ? "bg-warning/15 text-warning"
                  : "bg-success/15 text-success"
              }`}
            >
              {pending > 0 ? "Action Needed" : "All caught up"}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="tk-head text-[28px] font-semibold leading-[34px] tracking-tight tabular-nums">
              {pending}
            </p>
            <Clock
              size={22}
              className={pending > 0 ? "text-warning" : "text-success"}
            />
          </div>
          <p className="text-[13px] text-base-content/60">{flagLabel}</p>
        </article>

        {/* KPI 4: Positive sentiment */}
        <article className={`${KPI_CARD} border-t-info`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Positive Sentiment
            </span>
            <span className={`tk-mono rounded px-1.5 py-0.5 text-[11px] font-semibold ${CHIP_PRIMARY}`}>
              {stats.positiveCount} of {stats.total}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="tk-head text-[28px] font-semibold leading-[34px] tracking-tight tabular-nums">
              {stats.positivePct}%
            </p>
            <ThumbsUp size={22} className="text-success" />
          </div>
          <p className="truncate text-[13px] text-base-content/60">
            {stats.topPraisedTags.length > 0
              ? `${stats.topPraisedTags.join(" & ")} top-praised`
              : "No positive tags yet"}
          </p>
        </article>
      </section>

      {/* Rating breakdown + turf reputation table */}
      <section className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="tk-head text-lg font-semibold">
                Rating Breakdown
              </h2>
              <p className="text-[13px] text-base-content/60">
                Verified player scores across all venues
              </p>
            </div>
            <span className="tk-mono shrink-0 pt-0.5 text-xs font-semibold text-primary tabular-nums">
              {stats.fourStarPlusPct}% 4★+
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {stats.distribution.map(({ stars, count, pct }) => {
              const barColor =
                stars >= 4
                  ? "bg-primary"
                  : stars === 3
                  ? "bg-warning"
                  : "bg-error";
              return (
                <div
                  key={stars}
                  className="flex items-center gap-2"
                  title={`${count} review${count === 1 ? "" : "s"}`}
                >
                  <span className="tk-mono w-8 shrink-0 text-xs font-medium tabular-nums">
                    {stars} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-base-content/10">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="tk-mono w-10 shrink-0 text-right text-xs text-base-content/60 tabular-nums">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-base-content/10 pt-3 min-[420px]:grid-cols-2">
            {stats.categoryAverages.map((category) => (
              <div
                key={category.key}
                title={
                  category.count > 0
                    ? `Based on ${category.count} player rating${
                        category.count === 1 ? "" : "s"
                      }`
                    : "No players have rated this aspect yet"
                }
                className="flex items-center justify-between gap-2 rounded border border-base-content/10 bg-base-100/60 px-2.5 py-2"
              >
                <span className="truncate text-xs text-base-content/60">
                  {category.label}
                </span>
                <span
                  className={`tk-mono shrink-0 text-xs font-semibold tabular-nums ${
                    category.value == null
                      ? "text-base-content/35"
                      : category.value >= 4
                      ? "text-primary"
                      : category.value >= 3
                      ? "text-warning"
                      : "text-error"
                  }`}
                >
                  {category.value == null ? "—" : category.value.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="tk-head text-lg font-semibold">
                Rating by Turf Facility
              </h2>
              <p className="text-[13px] text-base-content/60">
                Click any venue to filter the review stream below
              </p>
            </div>
            <button
              type="button"
              onClick={onShowAll}
              disabled={turfFilter === "all"}
              className="shrink-0 text-xs font-semibold text-primary hover:underline disabled:cursor-default disabled:text-base-content/35 disabled:no-underline"
            >
              Show All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="border-b border-base-content/10 text-[11px] font-medium uppercase tracking-wider text-base-content/50">
                  <th className="py-2 pr-2 font-medium">Facility</th>
                  <th className="px-2 py-2 font-medium">Rating</th>
                  <th className="px-2 py-2 font-medium">Reviews</th>
                  <th className="px-2 py-2 font-medium">Reply Rate</th>
                  <th className="py-2 pl-2 text-right font-medium">Top Tag</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-base-content/10">
                {stats.turfRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-[13px] text-base-content/50"
                    >
                      No reviews across your turfs yet.
                    </td>
                  </tr>
                ) : (
                  stats.turfRows.map((turf) => {
                    const active = String(turfFilter) === String(turf.id);
                    const locationLine = [
                      shortLocation(turf.location),
                      turf.sports[0] || "Multi-Sport",
                    ]
                      .filter(Boolean)
                      .join(" • ");
                    return (
                      <tr
                        key={turf.id}
                        onClick={() => onSelectTurf(String(turf.id))}
                        className={`cursor-pointer transition-colors ${
                          active
                            ? "bg-primary/10"
                            : "hover:bg-base-content/5"
                        }`}
                      >
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-2">
                            {turf.image ? (
                              <img
                                src={turf.image}
                                alt={turf.name}
                                loading="lazy"
                                className="h-9 w-9 shrink-0 rounded border border-base-content/10 object-cover"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-base-content/10 bg-base-300/50 text-base-content/40">
                                <ImageOff size={16} />
                              </span>
                            )}
                            <div className="min-w-0 max-w-[220px]">
                              <p
                                className="truncate text-[13px] font-semibold"
                                title={turf.name}
                              >
                                {turf.name}
                              </p>
                              <p
                                className="tk-mono truncate text-[11px] text-base-content/50"
                                title={turf.location}
                              >
                                {locationLine || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td
                          className={`tk-mono whitespace-nowrap px-2 py-2.5 text-xs font-semibold tabular-nums ${
                            RATING_TEXT[ratingTone(turf.avgRating)]
                          }`}
                        >
                          {turf.avgRating.toFixed(1)} ★
                        </td>
                        <td className="tk-mono px-2 py-2.5 text-xs tabular-nums">
                          {turf.reviewCount}
                        </td>
                        <td
                          className={`tk-mono px-2 py-2.5 text-xs tabular-nums ${
                            RATE_TEXT[replyRateTone(turf.replyRate)]
                          }`}
                        >
                          {turf.replyRate}%
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <span
                            className={`inline-flex max-w-[140px] truncate rounded px-2 py-0.5 text-[11px] font-medium ${
                              turf.topTag === "General"
                                ? "border border-base-content/10 bg-base-300/40 text-base-content/60"
                                : "bg-primary/15 text-primary"
                            }`}
                          >
                            {turf.topTag}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
};

export default ReviewOverview;
