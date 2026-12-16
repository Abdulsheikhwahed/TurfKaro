import { useEffect, useMemo, useState } from "react";
import { Calendar, Check, Clock, MapPin, ShieldCheck } from "lucide-react";
import { inr } from "@components/command/DashboardUI";
import IdentityHoverCard from "@components/common/IdentityHoverCard";
import Avatar from "@components/common/Avatar";
import { toIntendedSlotDate } from "@utils/slotTime";

const IST = "Asia/Kolkata";

const timeLabel = (value) => {
  const date = toIntendedSlotDate(value);
  if (!date) return "—";
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: IST,
  });
};

const slotMs = (value) => toIntendedSlotDate(value)?.getTime() ?? NaN;

const dayLabel = (date) =>
  date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: IST,
  });

const phaseFor = (booking, now) => {
  const start = slotMs(booking.startTime);
  const end = slotMs(booking.endTime);
  if (Number.isNaN(start) || Number.isNaN(end)) return "upcoming";
  if (now >= start && now < end) return "live";
  if (now >= end) return "done";
  return "upcoming";
};

const PHASES = {
  live: { label: "Live now", dot: "bg-primary", text: "text-primary", border: "border-primary/40" },
  upcoming: { label: "Upcoming", dot: "bg-info", text: "text-info", border: "" },
  done: { label: "Done", dot: "bg-base-content/40", text: "text-base-content/50", border: "" },
};

// Today's schedule for the owner: who plays when, on which turf, and whether
// the money is already collected. Purely token-driven so it follows the theme.
const TodayBookings = ({ bookings = [] }) => {
  const [now, setNow] = useState(() => Date.now());

  // Keep the Live / Upcoming / Done state fresh without a full refetch.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const rows = useMemo(
    () =>
      [...(bookings || [])]
        .filter((booking) => booking.status !== "cancelled")
        .sort((a, b) => slotMs(a.startTime) - slotMs(b.startTime)),
    [bookings]
  );

  const paidAmount = rows
    .filter((booking) => booking.paymentStatus !== "pending")
    .reduce((sum, booking) => sum + (Number(booking.totalPrice) || 0), 0);
  const pending = rows.filter((booking) => booking.paymentStatus === "pending");
  const pendingAmount = pending.reduce(
    (sum, booking) => sum + (Number(booking.totalPrice) || 0),
    0
  );
  const next = rows.find((booking) => slotMs(booking.startTime) > now);

  return (
    <section
      aria-label="Today's bookings"
      className="rounded-md border border-base-content/10 bg-base-200 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Calendar size={16} className="text-primary" />
            Today&apos;s Bookings
          </h3>
          <p className="text-[13px] text-base-content/60">{dayLabel(new Date())}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="tk-mono rounded bg-base-300 px-2 py-1 font-semibold tabular-nums">
            {rows.length} {rows.length === 1 ? "booking" : "bookings"}
          </span>
          <span className="tk-mono rounded bg-success/15 px-2 py-1 font-semibold tabular-nums text-success">
            {inr(paidAmount)} paid
          </span>
          {pending.length > 0 && (
            <span className="tk-mono rounded bg-warning/15 px-2 py-1 font-semibold tabular-nums text-warning">
              {inr(pendingAmount)} to collect
            </span>
          )}
          {next && (
            <span className="tk-mono rounded bg-primary/10 px-2 py-1 font-semibold tabular-nums text-primary">
              Next {timeLabel(next.startTime)}
            </span>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1 py-8 text-center">
          <Calendar size={26} className="text-base-content/30" />
          <p className="text-sm text-base-content/60">No bookings today yet.</p>
          <p className="text-xs text-base-content/45">Your schedule is clear.</p>
        </div>
      ) : (
        <div className="mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
          {rows.map((booking) => {
            const phase = phaseFor(booking, now);
            const meta = PHASES[phase];
            const isPaid = booking.paymentStatus !== "pending";

            return (
              <article
                key={booking.id}
                className={`flex min-w-[240px] max-w-[270px] snap-start flex-col gap-2 rounded-md border border-base-content/10 bg-base-100 p-3 ${
                  meta.border
                } ${phase === "done" ? "opacity-70" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="tk-mono text-[13px] font-semibold tabular-nums">
                    {timeLabel(booking.startTime)} – {timeLabel(booking.endTime)}
                  </span>
                  <span className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold ${meta.text}`}>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${
                        phase === "live" ? "animate-pulse" : ""
                      }`}
                    />
                    {meta.label}
                  </span>
                </div>

                <IdentityHoverCard
                  name={booking.userName || "Unknown player"}
                  phone={booking.userPhone}
                  email={booking.userEmail}
                  avatar={booking.userAvatar}
                  subtitle="Player"
                  className="w-full min-w-0"
                >
                  <Avatar
                    src={booking.userAvatar}
                    name={booking.userName || "Unknown player"}
                    className="h-8 w-8"
                    textClassName="text-[11px]"
                  />
                  <div className="min-w-0 text-left">
                    <p className="truncate text-[13px] font-semibold">
                      {booking.userName || "Unknown player"}
                    </p>
                    <p className="truncate text-[11px] text-base-content/55">
                      {booking.userEmail || "—"}
                    </p>
                  </div>
                </IdentityHoverCard>

                <p className="flex items-center gap-1 text-[12px] text-base-content/70">
                  <MapPin size={13} className="shrink-0 text-base-content/50" />
                  <span className="truncate">{booking.turfName || "Unknown turf"}</span>
                </p>

                <div className="flex items-center justify-between gap-2 border-t border-base-content/10 pt-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <span
                      className={`badge badge-sm gap-1 ${
                        isPaid ? "badge-success" : "badge-warning"
                      }`}
                    >
                      {isPaid ? <Check size={11} /> : <Clock size={11} />}
                      {isPaid ? "Paid" : "Pending"}
                    </span>
                    {booking.checkedInAt && (
                      <span className="badge badge-primary badge-sm gap-1">
                        <ShieldCheck size={11} />
                        Checked in
                      </span>
                    )}
                  </div>
                  <span className="tk-mono text-[12px] font-semibold tabular-nums">
                    {inr(booking.totalPrice)}
                    <span className="ml-1 font-normal text-base-content/50">
                      · {booking.paymentMethod === "offline" ? "At venue" : "Online"}
                    </span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default TodayBookings;
