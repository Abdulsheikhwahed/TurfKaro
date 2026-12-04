import { getEndTime } from "../../utils/dateUtils";
import { Minus, Plus } from "lucide-react";

const DurationSelection = ({
  selectedStartTime,
  duration,
  handleDurationChange,
  isDurationAvailable,
}) => {
  const canDecrease = duration > 1;
  const canIncrease = duration < 3 && isDurationAvailable(selectedStartTime, duration + 1);

  return (
    <div className="mt-6 rounded-2xl border border-tk-border bg-tk-surface-2 p-4">
      <h3 className="text-lg font-semibold mb-3">Booking Duration</h3>
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          aria-label="Decrease duration"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-tk-border bg-tk-surface disabled:opacity-40"
          onClick={() => handleDurationChange(duration - 1)}
          disabled={!canDecrease}
        ><Minus size={18}/></button>
        <div className="text-center">
          <div className="text-2xl font-bold">{duration} hour{duration > 1 ? "s" : ""}</div>
          <div className="mt-1 text-sm text-tk-muted">{selectedStartTime} – {getEndTime(selectedStartTime, duration)}</div>
        </div>
        <button
          type="button"
          aria-label="Increase duration"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-tk-border bg-tk-surface disabled:opacity-40"
          onClick={() => handleDurationChange(duration + 1)}
          disabled={!canIncrease}
        ><Plus size={18}/></button>
      </div>
      <p className="mt-2 text-center text-xs text-tk-muted">Maximum duration: 3 hours, subject to availability.</p>
    </div>
  );
};

export default DurationSelection;
