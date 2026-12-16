import { useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Download, MessageSquare, Search, Star } from "lucide-react";
import useOwnerReviews from "@hooks/owner/useOwnerReviews";
import { computeReviewStats } from "@utils/reviewStats";
import ReviewsSkeleton from "./ReviewSkeleton";
import ReviewOverview from "./ReviewOverview";
import ReviewCard from "./ReviewCard";

const TABS = [
  { key: "all", label: "All Reviews" },
  { key: "needs-reply", label: "Needs Reply" },
  { key: "replied", label: "Replied" },
  { key: "flagged", label: "Flagged" },
];

const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const OwnerReviews = () => {
  const { reviews, turfs, loading, error, replyToReview, toggleFlag } =
    useOwnerReviews();
  const ownerName = useSelector(
    (state) => state?.auth?.user?.name || state?.auth?.name || "Owner"
  );

  const [search, setSearch] = useState("");
  const [turfFilter, setTurfFilter] = useState("all");
  const [starFilter, setStarFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("all");
  const streamRef = useRef(null);

  const stats = useMemo(
    () => computeReviewStats(reviews, turfs),
    [reviews, turfs]
  );

  const counts = useMemo(
    () => ({
      all: reviews.length,
      "needs-reply": reviews.filter((review) => !review.ownerReply).length,
      replied: reviews.filter((review) => Boolean(review.ownerReply)).length,
      flagged: reviews.filter((review) => review.flagged).length,
    }),
    [reviews]
  );

  const visibleReviews = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reviews.filter((review) => {
      if (
        turfFilter !== "all" &&
        String(review.turf?.id) !== String(turfFilter)
      ) {
        return false;
      }
      if (activeTab === "needs-reply" && review.ownerReply) return false;
      if (activeTab === "replied" && !review.ownerReply) return false;
      if (activeTab === "flagged" && !review.flagged) return false;

      const rating = Number(review.rating) || 0;
      if (starFilter === "5" && rating !== 5) return false;
      if (starFilter === "4" && rating !== 4) return false;
      if (starFilter === "low" && rating > 3) return false;

      if (!query) return true;
      const haystack = [
        review.user?.name,
        review.ref,
        review.booking?.passCode,
        review.booking?.id,
        review.turf?.name,
        review.sport,
        review.comment,
        review.ownerReply,
        ...(review.tags || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [reviews, search, turfFilter, starFilter, activeTab]);

  if (loading) return <ReviewsSkeleton />;
  if (error) return <div className="alert alert-error shadow-lg">{error}</div>;

  const handleJumpToPending = () => {
    setActiveTab("needs-reply");
    streamRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleResetFilters = () => {
    setSearch("");
    setTurfFilter("all");
    setStarFilter("all");
    setActiveTab("all");
  };

  const handleExport = () => {
    if (reviews.length === 0) {
      toast.error("No reviews to export yet");
      return;
    }
    const headers = [
      "Review ID",
      "Pass / Ref",
      "Player",
      "Turf",
      "Sport",
      "Rating",
      "Tags",
      "Status",
      "Flagged",
      "Comment",
      "Owner Reply",
      "Replied At",
      "Created At",
    ];
    const rows = reviews.map((review) => [
      review.id,
      review.ref,
      review.user?.name || "",
      review.turf?.name || "",
      review.sport || "",
      review.rating,
      (review.tags || []).join("; "),
      review.ownerReply ? "Replied" : "Needs Reply",
      review.flagged ? "Yes" : "No",
      review.comment || "",
      review.ownerReply || "",
      review.ownerReplyAt ? new Date(review.ownerReplyAt).toISOString() : "",
      review.createdAt ? new Date(review.createdAt).toISOString() : "",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `turfkaro-review-digest-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Review digest exported");
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Section header */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="tk-head text-2xl font-semibold tracking-tight sm:text-[28px] sm:leading-[34px]">
              Player Reviews &amp; Reputation
            </h1>
            <p className="mt-0.5 text-[13px] text-base-content/60">
              Track verified match ratings across your turfs, spot facility
              issues early, and reply to players.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded bg-primary px-3.5 py-2 text-xs font-semibold text-primary-content transition hover:brightness-95"
          >
            <Download size={15} />
            Export Digest
          </button>
        </div>

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <label className="relative flex w-full items-center md:max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 text-base-content/45"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reviews by player, booking ID, or keyword..."
              aria-label="Search reviews"
              className="w-full rounded border border-base-content/15 bg-base-200 py-2 pl-9 pr-3 text-[13px] text-base-content outline-none transition placeholder:text-base-content/40 focus:border-primary"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by turf"
              value={turfFilter}
              onChange={(event) => setTurfFilter(event.target.value)}
              className="max-w-full rounded border border-base-content/15 bg-base-200 px-3 py-2 text-xs font-medium text-base-content outline-none transition focus:border-primary"
            >
              <option value="all">
                All Turfs ({stats.turfRows.length})
              </option>
              {stats.turfRows.map((turf) => (
                <option key={turf.id} value={turf.id}>
                  {turf.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleJumpToPending}
              className="inline-flex items-center gap-1.5 rounded border border-primary/25 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:border-primary"
            >
              <MessageSquare size={15} />
              Jump to Pending ({counts["needs-reply"]})
            </button>
          </div>
        </div>
      </section>

      <ReviewOverview
        stats={stats}
        turfFilter={turfFilter}
        onSelectTurf={(id) => setTurfFilter(String(id))}
        onShowAll={() => setTurfFilter("all")}
      />

      {/* Reviews stream & response workspace */}
      <section ref={streamRef} className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 md:flex-row md:items-center md:justify-between">
          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="Review status filter"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                    active
                      ? "bg-primary text-primary-content"
                      : "bg-base-300/60 text-base-content/65 hover:text-base-content"
                  }`}
                >
                  {tab.label} ({counts[tab.key]})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by rating"
              value={starFilter}
              onChange={(event) => setStarFilter(event.target.value)}
              className="rounded border border-base-content/15 bg-base-300/50 px-2.5 py-1.5 text-xs font-medium text-base-content outline-none transition focus:border-primary"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars Only</option>
              <option value="4">4 Stars</option>
              <option value="low">3 Stars &amp; Below</option>
            </select>
            <span className="tk-mono text-xs text-base-content/55 tabular-nums">
              Showing {visibleReviews.length} of {reviews.length}
            </span>
          </div>
        </div>

        {visibleReviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {visibleReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                ownerName={ownerName}
                onReply={replyToReview}
                onToggleFlag={toggleFlag}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-md border border-base-content/10 bg-base-200 px-6 py-10 text-center">
            <Star size={30} className="text-base-content/40" />
            <p className="tk-head text-base font-semibold">
              {reviews.length === 0
                ? "No player reviews yet"
                : "No reviews match those filters"}
            </p>
            <p className="max-w-md text-[13px] text-base-content/60">
              {reviews.length === 0
                ? "Reviews from players will show up here as soon as matches are rated."
                : "Try clearing your search or switching back to All Turfs."}
            </p>
            {reviews.length > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-1 rounded bg-primary px-4 py-1.5 text-xs font-semibold text-primary-content transition hover:brightness-95"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default OwnerReviews;
