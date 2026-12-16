import { useState } from "react";
import useOwnerBookings from "@hooks/owner/useOwnerBookings";
import BookingsSkeleton from "./BookingsSkeleton";
import IdentityHoverCard from "@components/common/IdentityHoverCard";
import Avatar from "@components/common/Avatar";
import ScanPassModal from "./ScanPassModal";
import { toIntendedSlotDate } from "@utils/slotTime";
import { format } from "date-fns";
import {
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  ScanLine,
  ShieldCheck,
} from "lucide-react";

const formatTime = (dateString) => {
  const value = toIntendedSlotDate(dateString);
  return value ? format(value, "h:mm aa") : "—";
};

const formatVerifiedAt = (dateString) => {
  if (!dateString) return "—";
  const value = new Date(dateString);
  if (Number.isNaN(value.getTime())) return "—";
  return format(value, "dd MMM, h:mm aa");
};

const OwnerBookings = () => {
  const {
    bookings,
    loading,
    error,
    filterDays,
    setFilterDays,
    sortConfig,
    requestSort,
    applyBookingUpdate,
    refreshBookings,
  } = useOwnerBookings();
  const [scanOpen, setScanOpen] = useState(false);

  if (loading) return <BookingsSkeleton />;
  if (error) return <div className="alert alert-error shadow-lg">{error}</div>;

  const sortArrow = (key) =>
    sortConfig?.key === key ? (
      <ArrowUpDown size={14} className="ml-1 inline" />
    ) : null;

  const handleVerified = (payload) => {
    if (payload?.booking) applyBookingUpdate(payload.booking);
    refreshBookings();
  };

  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const verifiedCount = bookings.filter((booking) => booking.checkedInAt).length;
  const pendingCount = confirmedBookings.filter(
    (booking) => booking.paymentStatus !== "paid"
  ).length;
  const collected = confirmedBookings
    .filter((booking) => booking.paymentStatus === "paid")
    .reduce((sum, booking) => sum + (Number(booking.totalPrice) || 0), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="tk-head text-2xl font-semibold tracking-tight">
            Bookings Overview
          </h1>
          <p className="text-[13px] text-base-content/60">
            Every booking made across your turfs. Scan a player&apos;s match
            pass at the gate to confirm payment and check-in.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded bg-primary px-3 py-2 text-sm font-semibold text-primary-content transition hover:brightness-95"
          >
            <ScanLine size={16} />
            Scan QR Code
          </button>
          <select
            className="select select-bordered select-sm w-full sm:w-auto"
            value={filterDays}
            onChange={(e) => setFilterDays(Number(e.target.value))}
          >
            <option value={0}>All time</option>
            <option value={7}>Last 7 days</option>
            <option value={15}>Last 15 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 rounded-md border border-primary/20 bg-primary/10 p-4 sm:grid-cols-4">
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">
            Bookings
          </span>
          <span className="tk-head text-2xl font-semibold tabular-nums text-primary">
            {bookings.length}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">
            Collected
          </span>
          <span className="tk-head text-2xl font-semibold tabular-nums">
            ₹{collected.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">
            Checked in
          </span>
          <span className="tk-head text-2xl font-semibold tabular-nums">
            {verifiedCount}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">
            Pending collection
          </span>
          <span className="tk-head text-2xl font-semibold tabular-nums">
            {pendingCount}
          </span>
        </div>
      </section>

      <div className="overflow-x-auto rounded-md border border-base-content/10 bg-base-200">
        <table className="cc-table">
          <thead>
            <tr>
              <th>Turf / Pass</th>
              <th>Who</th>
              <th
                onClick={() => requestSort("startTime")}
                className="cursor-pointer select-none whitespace-nowrap"
              >
                Date &amp; Time {sortArrow("startTime")}
              </th>
              <th>Duration</th>
              <th
                onClick={() => requestSort("totalPrice")}
                className="cursor-pointer select-none"
              >
                Price {sortArrow("totalPrice")}
              </th>
              <th>Payment</th>
              <th>Check-in</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-base-content/60"
                >
                  No bookings in this range yet.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => {
                const intendedStart = toIntendedSlotDate(booking.startTime);
                const slotDate =
                  intendedStart ||
                  (booking.bookingDate ? new Date(booking.bookingDate) : null);
                const hasSlot = Boolean(intendedStart);
                return (
                  <tr key={booking.id}>
                    <td className="min-w-[190px]">
                      <div className="font-medium">
                        {booking.turfName || "—"}
                      </div>
                      <div className="tk-mono text-[11px] text-base-content/50">
                        #
                        {booking.passCode ||
                          String(booking.id || "").slice(-6).toUpperCase()}
                      </div>
                    </td>
                    <td>
                      <IdentityHoverCard
                        name={booking.userName || "Unknown player"}
                        phone={booking.userPhone}
                        email={booking.userEmail}
                        avatar={booking.userAvatar}
                        subtitle="Player"
                        className="max-w-[220px]"
                      >
                        <Avatar
                          src={booking.userAvatar}
                          name={booking.userName || "Unknown"}
                          className="h-7 w-7"
                          textClassName="text-[11px]"
                        />
                        <span className="truncate font-medium">
                          {booking.userName || "Unknown"}
                        </span>
                      </IdentityHoverCard>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar
                          size={13}
                          className="shrink-0 text-base-content/50"
                        />
                        <span className="tabular-nums">
                          {slotDate && !Number.isNaN(slotDate.getTime())
                            ? format(slotDate, "dd MMM yyyy")
                            : "—"}
                        </span>
                      </div>
                      {hasSlot && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-base-content/60">
                          <Clock
                            size={12}
                            className="shrink-0 text-base-content/45"
                          />
                          <span className="tabular-nums">
                            {formatTime(booking.startTime)} –{" "}
                            {formatTime(booking.endTime)}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap tabular-nums">
                      {booking.duration != null
                        ? `${Number(booking.duration).toFixed(2)} hrs`
                        : "—"}
                    </td>
                    <td>
                      <span className="badge badge-accent badge-lg gap-1 font-semibold">
                        <IndianRupee size={14} />
                        {Number(booking.totalPrice || 0).toLocaleString("en-IN")}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      {booking.status !== "confirmed" ? (
                        <span className="badge badge-error badge-sm font-semibold capitalize">
                          {booking.status === "refunded"
                            ? "Refunded"
                            : "Cancelled"}
                        </span>
                      ) : booking.paymentStatus === "paid" ? (
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="badge badge-success badge-sm gap-1 font-semibold">
                            <CheckCircle2 size={11} />
                            Paid
                          </span>
                          <span className="text-[11px] text-base-content/55">
                            {booking.paymentMethod === "offline"
                              ? "Collected at venue"
                              : "Online"}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="badge badge-warning badge-sm gap-1 font-semibold">
                            <Clock size={11} />
                            Pending
                          </span>
                          <span className="text-[11px] text-base-content/55">
                            Pay at venue
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {booking.checkedInAt ? (
                        <div className="flex flex-col items-start gap-0.5">
                          <span className="badge badge-primary badge-sm gap-1 font-semibold">
                            <ShieldCheck size={11} />
                            Verified
                          </span>
                          <span className="text-[11px] text-base-content/55">
                            {formatVerifiedAt(booking.checkedInAt)}
                          </span>
                        </div>
                      ) : booking.status === "confirmed" ? (
                        <span className="text-xs text-base-content/45">
                          Not checked in
                        </span>
                      ) : (
                        <span className="text-xs text-base-content/40">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-base-content/50">
        Showing {bookings.length} booking{bookings.length === 1 ? "" : "s"}
        {filterDays ? ` from the last ${filterDays} days` : " (all time)"}.
      </p>

      <ScanPassModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onVerified={handleVerified}
      />
    </div>
  );
};

export default OwnerBookings;
