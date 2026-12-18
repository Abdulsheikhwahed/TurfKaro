import { parse, isAfter, addHours } from "date-fns";
import { Check, Zap } from "lucide-react";
import { formatInr, getBandInfo } from "../../utils/pricing";

const TimeSelection = ({
  availableTimes,
  selectedStartTime,
  handleTimeSelection,
  isTimeSlotBooked,
  timeSlots,
  duration,
  dayPrices = [],
  dayType = "weekday",
}) => {
  const isTimeSlotSelected = (time) => {
    if (!selectedStartTime || !duration) return false;
    const start = parse(selectedStartTime, "hh:mm a", new Date());
    const end = addHours(start, duration);
    const current = parse(time, "hh:mm a", new Date());
    return current >= start && current < end;
  };

  const isTimeSlotDisabled = (time) => {
    const closeTime = parse(timeSlots.closeTime, "hh:mm a", new Date());
    const currentTime = parse(time, "hh:mm a", new Date());
    return isAfter(currentTime, closeTime) || isTimeSlotBooked(time);
  };

  const rowByLabel = new Map();
  for (const row of dayPrices || []) {
    if (row?.label) rowByLabel.set(String(row.label).trim().toUpperCase(), row);
  }

  const pricing = timeSlots?.pricing;
  const peakOn = Boolean(pricing?.peak?.enabled);
  const hourlyOn = Boolean(pricing?.hourly?.enabled);
  const fallbackPrice = Number(timeSlots.pricePerHour) || 0;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold">Select Start Time</h3>
          <p className="mt-0.5 text-xs text-tk-muted">
            {dayType === "weekend"
              ? "Weekend rates are applied to every slot on this date."
              : "Each slot shows its exact hourly rate for this date."}
          </p>
        </div>

        {(peakOn || hourlyOn) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
            {peakOn && (
              <>
                <span className="inline-flex items-center gap-1 rounded-full border border-tk-border bg-tk-surface px-2 py-0.5 text-tk-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-tk-muted" />
                  Off-Peak
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-tk-accent-15 px-2 py-0.5 text-tk-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-tk-accent" />
                  Peak
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-tk-accent-15 px-2 py-0.5 text-tk-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-tk-accent" />
                  Weekend
                </span>
              </>
            )}
            {hourlyOn && (
              <span className="inline-flex items-center gap-1 rounded-full bg-tk-accent-15 px-2 py-0.5 text-tk-accent">
                <Zap size={10} />
                Custom hour
              </span>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {availableTimes.map((time) => {
          const row = rowByLabel.get(String(time).trim().toUpperCase());
          const band = row ? getBandInfo(row.source, row.band) : null;
          const selected = isTimeSlotSelected(time);
          const booked = isTimeSlotBooked(time);
          const disabled = isTimeSlotDisabled(time);
          const activeTone =
            band && band.tone !== "standard" && band.tone !== "offpeak";
          const priceValue = Number.isFinite(Number(row?.price))
            ? Number(row?.price)
            : fallbackPrice;
          const statusLabel = disabled
            ? booked
              ? "Booked"
              : "Closed"
            : band?.label || "Standard";

          return (
            <button
              key={time}
              type="button"
              aria-pressed={selected}
              className={`group relative flex min-h-[92px] flex-col justify-between gap-1.5 rounded-2xl border px-3 py-2.5 text-left transition-all duration-200 ${
                selected
                  ? "border-transparent bg-tk-accent text-tk-on-accent shadow-[0_14px_32px_-14px_var(--tk-glow)]"
                  : disabled
                  ? "cursor-not-allowed border-tk-border bg-tk-surface-2 text-tk-muted opacity-60"
                  : "border-tk-border bg-tk-surface text-tk-text hover:-translate-y-0.5 hover:border-tk-accent hover:bg-tk-accent-10 hover:shadow-[0_12px_28px_-18px_var(--tk-glow)]"
              }`}
              onClick={() => handleTimeSelection(time)}
              disabled={disabled}
            >
              <span className="flex w-full items-center justify-between gap-1">
                <span
                  className={`font-mono text-[13px] font-semibold ${
                    disabled && !selected ? "line-through" : ""
                  }`}
                >
                  {time}
                </span>
                {selected ? (
                  <Check size={13} strokeWidth={3} />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      disabled
                        ? "bg-tk-muted"
                        : activeTone
                        ? "bg-tk-accent"
                        : "bg-tk-muted"
                    }`}
                  />
                )}
              </span>

              <span className="flex w-full items-baseline gap-1">
                <span className="font-display text-xl font-bold leading-none tabular-nums">
                  {formatInr(priceValue)}
                </span>
                <span
                  className={`text-[10px] ${
                    selected ? "text-tk-on-accent" : "text-tk-muted"
                  }`}
                >
                  /hr
                </span>
              </span>

              <span
                className={`inline-flex w-fit items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                  selected
                    ? "text-tk-on-accent"
                    : disabled
                    ? "bg-tk-surface text-tk-muted"
                    : activeTone
                    ? "bg-tk-accent-15 text-tk-accent"
                    : "bg-tk-surface-2 text-tk-muted"
                }`}
                style={
                  selected
                    ? {
                        backgroundColor:
                          "color-mix(in oklab, var(--tk-on-accent) 16%, transparent)",
                      }
                    : undefined
                }
              >
                {statusLabel === "Custom" ? (
                  <Zap size={10} />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-current"
                  />
                )}
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TimeSelection;
