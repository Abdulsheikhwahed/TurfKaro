import useOwnerBookings from "@hooks/owner/useOwnerBookings";
import BookingsSkeleton from "./BookingsSkeleton";
import IdentityHoverCard from "@components/common/IdentityHoverCard";
import Avatar from "@components/common/Avatar";
import { format } from "date-fns";
import { ArrowUpDown, Calendar, Clock, IndianRupee } from "lucide-react";

const formatTime = (dateString) => {
  if (!dateString) return "—";
  const value = new Date(dateString);
  if (Number.isNaN(value.getTime())) return "—";
  return format(value, "h:mm aa");
};

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const value = new Date(dateString);
  if (Number.isNaN(value.getTime())) return "—";
  return format(value, "dd MMM yyyy");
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
  } = useOwnerBookings();

  if (loading) return <BookingsSkeleton />;
  if (error) return <div className="alert alert-error shadow-lg">{error}</div>;

  const getSortDirection = (name) => {
    if (!sortConfig) return;
    return sortConfig.key === name ? sortConfig.direction : undefined;
  };

  const sortArrow = (key) =>
    getSortDirection(key) ? <ArrowUpDown size={14} className="ml-1 inline" /> : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="tk-head text-2xl font-semibold tracking-tight">Bookings Overview</h1>
          <p className="text-[13px] text-base-content/60">
            Every booking made across your turfs.
          </p>
        </div>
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

      <section className="grid grid-cols-2 gap-4 rounded-md border border-primary/20 bg-primary/10 p-4 sm:grid-cols-3">
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">Bookings</span>
          <span className="tk-head text-2xl font-semibold tabular-nums text-primary">
            {bookings.length}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-base-content/60">Revenue</span>
          <span className="tk-head text-2xl font-semibold tabular-nums">
            ₹{bookings.reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0).toLocaleString("en-IN")}
          </span>
        </div>
        <div className="col-span-2 flex flex-col sm:col-span-1">
          <span className="text-xs font-medium text-base-content/60">Range</span>
          <span className="tk-head text-2xl font-semibold">
            {filterDays ? `${filterDays} days` : "All time"}
          </span>
        </div>
      </section>

      <div className="overflow-x-auto rounded-md border border-base-content/10 bg-base-200">
        <table className="cc-table">
          <thead>
            <tr>
              <th>Turf</th>
              <th>Who</th>
              <th onClick={() => requestSort("startTime")} className="cursor-pointer select-none">
                Start Time {sortArrow("startTime")}
              </th>
              <th onClick={() => requestSort("endTime")} className="cursor-pointer select-none">
                End Time {sortArrow("endTime")}
              </th>
              <th onClick={() => requestSort("bookingDate")} className="cursor-pointer select-none">
                Date {sortArrow("bookingDate")}
              </th>
              <th>Duration</th>
              <th onClick={() => requestSort("totalPrice")} className="cursor-pointer select-none">
                Price {sortArrow("totalPrice")}
              </th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-base-content/60">
                  No bookings in this range yet.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="whitespace-nowrap font-medium">{booking.turfName || "—"}</td>
                  <td>
                    <IdentityHoverCard
                      name={booking.userName || "Unknown player"}
                      phone={booking.userPhone}
                      email={booking.userEmail}
                      avatar={booking.userAvatar}
                      subtitle="Player"
                      className="max-w-[240px]"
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
                    <Clock size={14} className="mr-1 inline text-base-content/50" />
                    {formatTime(booking.startTime)}
                  </td>
                  <td className="whitespace-nowrap">
                    <Clock size={14} className="mr-1 inline text-base-content/50" />
                    {formatTime(booking.endTime)}
                  </td>
                  <td className="whitespace-nowrap">
                    <Calendar size={14} className="mr-1 inline text-base-content/50" />
                    {formatDate(booking.bookingDate)}
                  </td>
                  <td className="whitespace-nowrap tabular-nums">
                    {booking.duration != null ? `${Number(booking.duration).toFixed(2)} hrs` : "—"}
                  </td>
                  <td>
                    <span className="badge badge-accent badge-lg gap-1 font-semibold">
                      <IndianRupee size={14} />
                      {Number(booking.totalPrice || 0).toLocaleString("en-IN")}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-base-content/50">
        Showing {bookings.length} booking{bookings.length === 1 ? "" : "s"}
        {filterDays ? ` from the last ${filterDays} days` : " (all time)"}.
      </p>
    </div>
  );
};

export default OwnerBookings;
