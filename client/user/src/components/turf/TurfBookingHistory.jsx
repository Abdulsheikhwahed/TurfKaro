import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  Clock3,
  MapPin,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from "lucide-react";
import useBookingHistory from "../../hooks/useBookingHistory";
import useWriteReview from "../../hooks/useWriteReview";
import TurfBookingHistorySkeleton from "../../components/ui/TurfBookingHistorySkeleton";
import WriteReview from "../../components/reviews/WriteReview";
import MatchPassModal from "./MatchPassModal";
import Footer from "../layout/Footer";

const inr = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const categoryFor = (booking, now) => {
  if (booking.status === "cancelled" || booking.status === "refunded") {
    return "cancelled";
  }
  const endMs = booking.timeSlot?.endMs;
  if (typeof endMs === "number" && !Number.isNaN(endMs)) {
    return endMs > now ? "upcoming" : "completed";
  }
  return booking.status === "confirmed" ? "upcoming" : "completed";
};

const cardStatusLabel = (booking, category) => {
  if (category === "cancelled") {
    return booking.status === "refunded" ? "Refunded" : "Cancelled";
  }
  if (category === "completed") return "Completed";
  return "Confirmed";
};

const statusPillClass = (category) => {
  if (category === "upcoming") {
    return "border border-tk-accent/30 bg-tk-accent-15 text-tk-accent";
  }
  if (category === "cancelled") {
    return "border border-error/20 bg-error/10 text-error";
  }
  return "border border-tk-border bg-tk-surface-2 text-tk-muted";
};

const TurfThumb = ({ turf }) => {
  const [failed, setFailed] = useState(false);
  const src = turf?.image || turf?.images?.[0] || "";

  if (!src || failed) {
    return (
      <div className="flex h-full min-h-[140px] w-full items-center justify-center bg-tk-surface-2 text-tk-muted">
        <MapPin size={26} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={turf?.name || "Turf"}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
};

const MetricCard = ({ label, value, icon, accent = false }) => (
  <div className="flex items-center justify-between gap-3 rounded-2xl border border-tk-border bg-tk-surface p-5">
    <div className="min-w-0">
      <p className="text-xs font-medium tracking-wide text-tk-muted">{label}</p>
      <p
        className={`mt-1 truncate font-display text-3xl font-semibold tabular-nums sm:text-4xl ${
          accent ? "text-tk-accent" : "text-tk-text"
        }`}
      >
        {value}
      </p>
    </div>
    <span
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
        accent
          ? "bg-tk-accent-15 text-tk-accent"
          : "bg-tk-surface-2 text-tk-muted"
      }`}
    >
      {icon}
    </span>
  </div>
);

const TurfBookingHistory = () => {
  const { loading, bookings, cancelBooking } = useBookingHistory();
  const {
    isReviewModalOpen,
    rating,
    review,
    categories: reviewCategories,
    isSubmitting,
    openReviewModal,
    closeReviewModal,
    handleRatingChange,
    handleReviewChange,
    handleCategoryChange,
    submitReview,
  } = useWriteReview();

  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [passBookingId, setPassBookingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  // Keep upcoming/completed classification fresh without refetching.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const closePassModal = useMemo(() => () => setPassBookingId(null), []);

  const decorated = useMemo(
    () =>
      bookings.map((booking) => ({
        booking,
        category: categoryFor(booking, now),
      })),
    [bookings, now]
  );

  const counts = useMemo(() => {
    const result = { all: decorated.length, upcoming: 0, completed: 0, cancelled: 0 };
    decorated.forEach(({ category }) => {
      result[category] += 1;
    });
    return result;
  }, [decorated]);

  const totalSpent = useMemo(
    () =>
      decorated.reduce((sum, { booking, category }) => {
        if (category === "cancelled") return sum;
        if (booking.paymentStatus !== "paid") return sum;
        return sum + (Number(booking.totalPrice) || 0);
      }, 0),
    [decorated]
  );

  const tabs = useMemo(
    () => [
      { id: "all", label: "All", count: counts.all },
      { id: "upcoming", label: "Upcoming", count: counts.upcoming },
      { id: "completed", label: "Completed", count: counts.completed },
      ...(counts.cancelled > 0
        ? [{ id: "cancelled", label: "Cancelled", count: counts.cancelled }]
        : []),
    ],
    [counts]
  );

  const effectiveTab = tabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : "all";

  const visibleBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    const order = { upcoming: 0, completed: 1, cancelled: 2 };

    return decorated
      .filter(({ booking, category }) => {
        if (effectiveTab !== "all" && category !== effectiveTab) return false;
        if (!query) return true;

        const turf = booking.turf || {};
        const haystack = [
          turf.name,
          turf.location,
          (turf.sportTypes || []).join(" "),
          booking.passCode,
          booking._id,
          booking.status,
          booking.paymentMethod,
          booking.paymentStatus,
          booking.timeSlot?.dayLabel,
          booking.timeSlot?.slotLabel,
          booking.totalPrice,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return haystack.includes(query);
      })
      .sort((a, b) => {
        const groupDiff = order[a.category] - order[b.category];
        if (groupDiff !== 0) return groupDiff;

        const aStart =
          a.booking.timeSlot?.startMs ??
          new Date(a.booking.createdAt || 0).getTime();
        const bStart =
          b.booking.timeSlot?.startMs ??
          new Date(b.booking.createdAt || 0).getTime();

        return a.category === "upcoming" ? aStart - bStart : bStart - aStart;
      });
  }, [decorated, effectiveTab, search]);

  const passBooking = useMemo(
    () => (passBookingId ? bookings.find((b) => b._id === passBookingId) || null : null),
    [bookings, passBookingId]
  );

  const handleCancel = async (booking) => {
    if (cancellingId) return;
    const offline = (booking.paymentMethod || "online") === "offline";
    const message = offline
      ? "Cancel this pay-at-turf booking? No online refund is needed."
      : "Cancel this booking? If eligible, a full refund will be initiated.";
    if (!window.confirm(message)) return;

    setCancellingId(booking._id);
    try {
      await cancelBooking(booking._id);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <TurfBookingHistorySkeleton />;
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-tk-bg text-tk-text">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-4 pb-16 pt-2 md:px-6">
        {/* Page header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-tk-text md:text-4xl">
              My Bookings
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-tk-muted md:text-[15px]">
              Manage upcoming match passes, check gate QR codes, and rebook
              favorite arenas.
            </p>
          </div>
          <Link
            to="/auth#turfs"
            className="inline-flex w-fit items-center justify-center gap-1.5 rounded-full bg-tk-accent px-5 py-2.5 text-sm font-semibold text-tk-on-accent transition hover:brightness-95"
          >
            <Plus size={17} />
            Book Another Turf
          </Link>
        </header>

        {/* Summary metrics */}
        <section
          aria-label="Booking summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <MetricCard
            label="Upcoming Matches"
            value={counts.upcoming}
            icon={<CalendarCheck size={20} />}
            accent
          />
          <MetricCard
            label="Completed Games"
            value={counts.completed}
            icon={<CheckCircle2 size={20} />}
          />
          <MetricCard
            label="Total Spent"
            value={inr(totalSpent)}
            icon={<Wallet size={20} />}
          />
        </section>

        {/* Filter tabs & search */}
        {bookings.length > 0 && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter bookings by status"
            >
              {tabs.map((tab) => {
                const active = effectiveTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-pressed={active}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-tk-accent text-tk-on-accent"
                        : "border border-tk-border bg-tk-surface text-tk-text hover:border-tk-accent/60"
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <label className="flex w-full items-center gap-2 rounded-full border border-tk-border bg-tk-surface px-4 py-2 transition focus-within:border-tk-accent sm:max-w-xs">
              <Search size={16} className="shrink-0 text-tk-muted" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search turf or #ID..."
                aria-label="Search bookings"
                className="w-full min-w-0 bg-transparent text-sm text-tk-text outline-none placeholder:text-tk-muted"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="text-tk-muted transition hover:text-tk-text"
                >
                  <X size={15} />
                </button>
              )}
            </label>
          </div>
        )}

        {/* Bookings list */}
        {bookings.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-tk-border bg-tk-surface px-6 py-16 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-tk-accent-15 text-tk-accent">
              <CalendarX2 size={26} />
            </span>
            <h2 className="font-display text-xl font-semibold text-tk-text">
              No bookings yet
            </h2>
            <p className="max-w-sm text-sm text-tk-muted">
              Book your first turf and your match pass will show up here with a
              scannable QR code.
            </p>
            <Link
              to="/auth#turfs"
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-tk-accent px-5 py-2.5 text-sm font-semibold text-tk-on-accent transition hover:brightness-95"
            >
              <Plus size={16} />
              Explore Turfs
            </Link>
          </section>
        ) : visibleBookings.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-tk-border bg-tk-surface px-6 py-14 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-tk-surface-2 text-tk-muted">
              <Search size={22} />
            </span>
            <h2 className="font-display text-lg font-semibold text-tk-text">
              No bookings match your filters
            </h2>
            <p className="text-sm text-tk-muted">
              Try a different status tab or clear your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab("all");
                setSearch("");
              }}
              className="mt-1 rounded-full border border-tk-border px-4 py-1.5 text-sm font-semibold text-tk-text transition hover:border-tk-accent"
            >
              Clear filters
            </button>
          </section>
        ) : (
          <section
            aria-label="Bookings list"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            {visibleBookings.map(({ booking, category }) => {
              const turf = booking.turf || {};
              const displayId = booking.passCode
                ? booking.passCode
                : String(booking._id || "").slice(-6).toUpperCase();
              const sports = turf.sportTypes?.length
                ? turf.sportTypes.join(" • ")
                : "Multi-Sport Arena";
              const price = inr(booking.totalPrice);
              const isUpcoming = category === "upcoming";
              const isCompleted = category === "completed";
              const isCancelled = category === "cancelled";
              const isPaid = booking.paymentStatus === "paid";
              const isOffline = (booking.paymentMethod || "online") === "offline";
              const checkedIn = Boolean(booking.checkedInAt);

              let paymentLabel = "Payment pending";
              if (isPaid) {
                paymentLabel = isOffline ? "Paid at venue" : "Paid online";
              } else if (isOffline) {
                paymentLabel = `Pay ${price} at turf`;
              }

              return (
                <article
                  key={booking._id}
                  className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-tk-border bg-tk-surface"
                >
                  <div className="flex min-w-0 flex-1 flex-col sm:flex-row">
                    <div className="aspect-video w-full shrink-0 overflow-hidden sm:aspect-auto sm:min-h-[172px] sm:w-44">
                      <TurfThumb turf={turf} />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-semibold tracking-wide text-tk-muted">
                            #{displayId}
                          </span>
                          <h3 className="mt-0.5 font-display text-lg font-semibold leading-snug text-tk-text">
                            {turf.name || "Turf Arena"}
                          </h3>
                          <p className="mt-0.5 text-sm text-tk-muted">{sports}</p>
                          {turf.location && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-tk-muted">
                              <MapPin size={12} className="shrink-0" />
                              <span className="truncate" title={turf.location}>
                                {turf.location}
                              </span>
                            </p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusPillClass(
                            category
                          )}`}
                        >
                          {cardStatusLabel(booking, category)}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-tk-border pt-3">
                        <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold leading-snug tabular-nums text-tk-text">
                          <Clock3 size={13} className="shrink-0 text-tk-muted" />
                          <span className="min-w-0 break-words">
                            {booking.timeSlot?.dayLabel || "Date unavailable"} •{" "}
                            {booking.timeSlot?.slotLabel || "Time unavailable"}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-tk-accent">
                          {price}
                        </span>
                      </div>
                    </div>
                  </div>

                  <footer className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-tk-border bg-tk-bg/60 px-5 py-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {isCancelled ? (
                        <span className="rounded-full bg-error/10 px-2.5 py-1 text-[11px] font-semibold text-error">
                          {isOffline ? "No payment collected" : "Refund initiated"}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isPaid
                              ? "bg-tk-accent-15 text-tk-accent"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <Clock3 size={12} />
                          )}
                          {paymentLabel}
                        </span>
                      )}
                      {checkedIn && !isCancelled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck size={12} />
                          Checked in
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isUpcoming && !checkedIn && (
                        <button
                          type="button"
                          onClick={() => handleCancel(booking)}
                          disabled={cancellingId === booking._id}
                          title="Cancellation is allowed only at least 12 hours before the booking."
                          className="rounded-full border border-tk-border px-4 py-1.5 text-xs font-semibold text-tk-text transition hover:border-error hover:text-error disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {cancellingId === booking._id ? "Cancelling…" : "Cancel"}
                        </button>
                      )}
                      {isUpcoming && (
                        <button
                          type="button"
                          onClick={() => setPassBookingId(booking._id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-tk-accent px-4 py-1.5 text-xs font-semibold text-tk-on-accent transition hover:brightness-95"
                        >
                          <QrCode size={14} />
                          View Match Pass
                        </button>
                      )}
                      {isCompleted && turf._id && (
                        <button
                          type="button"
                          onClick={() => openReviewModal(turf._id, booking._id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-tk-border px-4 py-1.5 text-xs font-semibold text-tk-text transition hover:border-tk-accent"
                        >
                          <Star size={14} />
                          Rate Arena
                        </button>
                      )}
                      {(isCompleted || isCancelled) && turf._id && (
                        <Link
                          to={`/auth/turf/${turf._id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-tk-accent px-4 py-1.5 text-xs font-semibold text-tk-on-accent transition hover:brightness-95"
                        >
                          <RotateCcw size={14} />
                          Book Again
                        </Link>
                      )}
                    </div>
                  </footer>
                </article>
              );
            })}
          </section>
        )}
      </div>

      <Footer />

      {passBooking && (
        <MatchPassModal booking={passBooking} onClose={closePassModal} />
      )}

      {isReviewModalOpen && (
        <WriteReview
          rating={rating}
          review={review}
          categories={reviewCategories}
          isSubmitting={isSubmitting}
          onClose={closeReviewModal}
          onRatingChange={handleRatingChange}
          onReviewChange={handleReviewChange}
          onCategoryChange={handleCategoryChange}
          onSubmit={submitReview}
        />
      )}
    </div>
  );
};

export default TurfBookingHistory;
