import useOwnerBookings from "@hooks/owner/useOwnerBookings";
import BookingsSkeleton from "./BookingsSkeleton";
import { format, subHours, subMinutes } from "date-fns";
import { ArrowUpDown, Calendar, Clock, User, IndianRupee } from "lucide-react";
import Avatar from "react-avatar";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "@hooks/useAxiosInstance";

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

  const [turfs, setTurfs] = useState([]);
  const [blockForm, setBlockForm] = useState({ turfId: "", startTime: "", endTime: "", reason: "Maintenance/private event" });
  useEffect(() => { axiosInstance.get("/api/owner/turf/all").then((r) => setTurfs(r.data || [])).catch(() => {}); }, []);
  const submitBlock = async (e) => { e.preventDefault(); try { await axiosInstance.post("/api/owner/bookings/block-slot", blockForm); toast.success("Slot blocked"); setBlockForm({ ...blockForm, startTime: "", endTime: "" }); } catch (err) { toast.error(err.response?.data?.message || "Unable to block slot"); } };

  if (loading) return <BookingsSkeleton />;
  if (error) return <div className="alert alert-error shadow-lg">{error}</div>;

  const getSortDirection = (name) => {
    if (!sortConfig) {
      return;
    }
    return sortConfig.key === name ? sortConfig.direction : undefined;
  };

  const formatTime = (dateString) => {
    // Subtract 5 hours and 30 minutes from the time
    const adjustedDate = subMinutes(subHours(new Date(dateString), 5), 30);
    return format(adjustedDate, "h:mm aa");
  };

  return (
    <div className="p-4 md:p-6 bg-base-200 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6 text-primary">Bookings Overview</h1>
        <form onSubmit={submitBlock} className="card bg-base-100 shadow p-4 mb-6 space-y-3">
          <h2 className="text-lg font-bold">Block a turf slot</h2>
          <p className="text-sm opacity-70">Reserve a time for maintenance or a private event. Existing bookings cannot be overwritten.</p>
          <select required className="select select-bordered" value={blockForm.turfId} onChange={(e)=>setBlockForm({...blockForm,turfId:e.target.value})}><option value="">Choose turf</option>{turfs.map(t=><option key={t._id} value={t._id}>{t.name}</option>)}</select>
          <div className="grid md:grid-cols-2 gap-3"><input required type="datetime-local" className="input input-bordered" value={blockForm.startTime} onChange={(e)=>setBlockForm({...blockForm,startTime:e.target.value})}/><input required type="datetime-local" className="input input-bordered" value={blockForm.endTime} onChange={(e)=>setBlockForm({...blockForm,endTime:e.target.value})}/></div>
          <input className="input input-bordered" value={blockForm.reason} onChange={(e)=>setBlockForm({...blockForm,reason:e.target.value})} placeholder="Reason"/>
          <button type="submit" className="btn btn-primary">Block Slot</button>
        </form>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 md:mb-6 gap-4">
          <select
            className="select select-primary w-full md:w-auto max-w-xs"
            value={filterDays}
            onChange={(e) => setFilterDays(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={15}>Last 15 days</option>
            <option value={30}>Last 30 days</option>
          </select>

          <div className="stats shadow w-full md:w-auto">
            <div className="stat">
              <div className="stat-figure text-secondary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  className="inline-block w-8 h-8 stroke-current"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  ></path>
                </svg>
              </div>
              <div className="stat-title">Total Bookings</div>
              <div className="stat-value">{bookings.length}</div>
              <div className="stat-desc">From last {filterDays} days</div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto bg-base-100 rounded-lg shadow-xl">
          <table className="table w-full">
            <thead>
              <tr>
                <th>Turf</th>
                <th>User</th>
                <th
                  onClick={() => requestSort("startTime")}
                  className="cursor-pointer"
                >
                  Start Time{" "}
                  {getSortDirection("startTime") && (
                    <ArrowUpDown size={16} className="inline" />
                  )}
                </th>
                <th
                  onClick={() => requestSort("endTime")}
                  className="cursor-pointer"
                >
                  End Time{" "}
                  {getSortDirection("endTime") && (
                    <ArrowUpDown size={16} className="inline" />
                  )}
                </th>
                <th
                  onClick={() => requestSort("bookingDate")}
                  className="cursor-pointer"
                >
                  Date{" "}
                  {getSortDirection("bookingDate") && (
                    <ArrowUpDown className="inline" size={16} />
                  )}
                </th>
                <th>Duration</th>
                <th
                  onClick={() => requestSort("totalPrice")}
                  className="cursor-pointer"
                >
                  Price{" "}
                  {getSortDirection("totalPrice") && (
                    <ArrowUpDown size={16} className="inline" />
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} className="hover">
                  <td className="whitespace-nowrap">{booking.turfName}</td>
                  <td>
                    <div className="flex items-center space-x-3">
                      <Avatar name={booking.userName} size="32" round={true} />
                      <div className="hidden md:block font-bold">
                        {booking.userName}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap">
                    <Clock size={16} className="inline mr-1" />
                    {formatTime(booking.startTime)}
                  </td>
                  <td className="whitespace-nowrap">
                    <Clock size={16} className="inline mr-1" />
                    {formatTime(booking.endTime)}
                  </td>
                  <td className="whitespace-nowrap">
                    <Calendar size={16} className="inline mr-1" />
                    {format(new Date(booking.bookingDate), "dd MMM yyyy")}
                  </td>
                  <td>{booking.duration.toFixed(2)} hrs</td>
                  <td>
                    <span className="badge badge-accent badge-lg">
                      <IndianRupee size={16} className="inline mr-1" />
                      {booking.totalPrice}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 md:mt-6 text-sm text-base-content opacity-70">
          Showing {bookings.length} bookings from the last {filterDays} days
        </div>
      </div>
    </div>
  );
};

export default OwnerBookings;
