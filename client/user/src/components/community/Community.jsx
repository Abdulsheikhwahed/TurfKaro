import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import axiosInstance from "../../hooks/useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

export default function Community() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [bookingId, setBookingId] = useState("");
  const [sport, setSport] = useState("Football");
  const [players, setPlayers] = useState(2);
  const [details, setDetails] = useState("");

  const loadPosts = useCallback(async () => {
    try {
      const { data } = await axios.get(
        "http://localhost:5000/api/community/matches"
      );
      setPosts(data);
    } catch {
      toast.error("Unable to load match posts");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBookings = useCallback(() => {
    axiosInstance
      .get("/api/user/booking/get-bookings")
      .then((r) => setBookings(r.data.filter((b) => b.timeSlot && b.turf)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadPosts();
    loadBookings();
  }, [loadPosts, loadBookings]);

  useRealtimeRefresh(["community:changed", "booking:changed"], () => {
    loadPosts();
    loadBookings();
  });

  const create = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/api/community/matches", {
        booking: bookingId,
        sport,
        playersNeeded: players,
        details,
      });
      toast.success("Match post created");
      setBookingId("");
      loadPosts();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Could not create post"
      );
    }
  };

  const join = async (id) => {
    try {
      await axiosInstance.post(`/api/community/matches/${id}/join`);
      toast.success("Joined the match post");
      loadPosts();
    } catch (e) {
      toast.error(e.response?.data?.message || "Could not join post");
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-bold">Find Players</h1>
      <p className="mt-2 text-tk-muted">
        Join open match posts from players with bookings.
      </p>
      <form
        onSubmit={create}
        className="mt-5 grid gap-3 rounded-2xl border p-4 md:grid-cols-2"
      >
        <h2 className="font-semibold md:col-span-2">
          Create a post from a booking
        </h2>
        <select
          required
          value={bookingId}
          onChange={(e) => setBookingId(e.target.value)}
          className="rounded-xl border bg-transparent p-3"
        >
          <option value="">Select your booking</option>
          {bookings.map((b) => (
            <option key={b._id} value={b._id}>
              {b.turf.name} • {new Date(b.timeSlot.startTime).toLocaleString()}
            </option>
          ))}
        </select>
        <input
          value={sport}
          onChange={(e) => setSport(e.target.value)}
          placeholder="Sport"
          className="rounded-xl border bg-transparent p-3"
        />
        <input
          type="number"
          min="1"
          max="30"
          value={players}
          onChange={(e) => setPlayers(Number(e.target.value))}
          placeholder="Players needed"
          className="rounded-xl border bg-transparent p-3"
        />
        <input
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Details (optional)"
          className="rounded-xl border bg-transparent p-3 md:col-span-2"
        />
        <button
          className="rounded-full bg-tk-accent px-5 py-2 font-semibold text-tk-on-accent md:col-span-2"
          disabled={!bookingId}
        >
          Post players needed
        </button>
      </form>
      {loading ? (
        <p className="mt-8">Loading…</p>
      ) : posts.length === 0 ? (
        <p className="mt-8 rounded-xl border p-6">No open posts yet.</p>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {posts.map((p) => (
            <article key={p._id} className="rounded-2xl border p-5">
              <h2 className="text-xl font-semibold">{p.sport}</h2>
              <p className="mt-1">
                {p.turf?.name} • {p.turf?.location}
              </p>
              <p className="mt-2">Host: {p.host?.name || "Player"}</p>
              <p className="mt-2">
                Players needed:{" "}
                {Math.max(0, p.playersNeeded - (p.joined?.length || 0))}
              </p>
              {p.details && <p className="mt-2 text-sm">{p.details}</p>}
              <button
                onClick={() => join(p._id)}
                disabled={p.status !== "open"}
                className="mt-4 rounded-full bg-tk-accent px-5 py-2 font-semibold text-tk-on-accent disabled:opacity-50"
              >
                Join
              </button>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
