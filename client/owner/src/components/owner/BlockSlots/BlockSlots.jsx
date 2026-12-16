import { useCallback, useEffect, useState } from "react";
import axiosInstance from "@hooks/useAxiosInstance";
import toast from "react-hot-toast";
import useRealtimeRefresh from "../../../realtime/useRealtimeRefresh";

const emptyForm = {
  turfId: "",
  startTime: "",
  endTime: "",
  reason: "Maintenance/private event",
};

const BlockSlots = () => {
  const [turfs, setTurfs] = useState([]);
  const [loadingTurfs, setLoadingTurfs] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadTurfs = useCallback(async () => {
    try {
      const res = await axiosInstance.get("/api/owner/turf/all");
      setTurfs(res.data || []);
    } catch {
      toast.error("Could not load your turfs");
    } finally {
      setLoadingTurfs(false);
    }
  }, []);

  useEffect(() => {
    loadTurfs();
  }, [loadTurfs]);

  useRealtimeRefresh("turf:changed", loadTurfs);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (new Date(form.endTime) <= new Date(form.startTime)) {
      toast.error("End time must be after the start time");
      return;
    }
    try {
      setSaving(true);
      await axiosInstance.post("/api/owner/bookings/block-slot", form);
      toast.success("Slot blocked");
      setForm((prev) => ({ ...prev, startTime: "", endTime: "" }));
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to block slot");
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    "w-full rounded border border-base-content/15 bg-base-100 px-3 py-2 text-[13px] focus:border-primary focus:outline-none";
  const labelClass = "text-xs font-medium text-base-content/60";

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="tk-head text-2xl font-semibold tracking-tight sm:text-[28px] sm:leading-[34px]">
          Block Time Slots
        </h1>
        <p className="text-[13px] text-base-content/60">
          Reserve a time for maintenance or a private event. Existing bookings cannot be overwritten.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form
          onSubmit={submit}
          className="flex flex-col gap-4 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-7"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="block-turf" className={labelClass}>
              Turf
            </label>
            <select
              id="block-turf"
              required
              className={fieldClass}
              value={form.turfId}
              onChange={update("turfId")}
              disabled={loadingTurfs}
            >
              <option value="">{loadingTurfs ? "Loading turfs…" : "Choose turf"}</option>
              {turfs.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <label htmlFor="block-start" className={labelClass}>
                Starts
              </label>
              <input
                id="block-start"
                required
                type="datetime-local"
                className={fieldClass}
                value={form.startTime}
                onChange={update("startTime")}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="block-end" className={labelClass}>
                Ends
              </label>
              <input
                id="block-end"
                required
                type="datetime-local"
                className={fieldClass}
                value={form.endTime}
                onChange={update("endTime")}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="block-reason" className={labelClass}>
              Reason
            </label>
            <input
              id="block-reason"
              className={fieldClass}
              value={form.reason}
              onChange={update("reason")}
              placeholder="Reason"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-primary px-4 py-2 text-[13px] font-semibold text-primary-content hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Blocking…" : "Block slot"}
            </button>
          </div>
        </form>

        <aside className="flex flex-col gap-2 rounded-md border border-base-content/10 bg-base-200 p-4 lg:col-span-5">
          <h3 className="text-base font-semibold">Before you block</h3>
          <p className="text-[13px] text-base-content/60">
            Use this for maintenance or a private event on one turf at a time.
          </p>
          <p className="text-[13px] text-base-content/60">
            Existing bookings cannot be overwritten, so check the Bookings page for
            anything already booked in that window.
          </p>
        </aside>
      </div>
    </div>
  );
};

export { BlockSlots };
export default BlockSlots;
