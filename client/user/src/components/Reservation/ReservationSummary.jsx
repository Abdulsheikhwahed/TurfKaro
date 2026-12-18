import { format } from "date-fns";
import { Calendar, Clock, IndianRupee, Sparkles } from "lucide-react";
import { getEndTime } from "../../utils/dateUtils";
import { formatInr, getBandInfo } from "../../utils/pricing";

const TONE_CHIP = {
  custom: "bg-tk-accent-15 text-tk-accent",
  peak: "bg-tk-accent-15 text-tk-accent",
  weekend: "bg-tk-accent-15 text-tk-accent",
  offpeak: "bg-tk-surface text-tk-muted",
  standard: "bg-tk-surface text-tk-muted",
};

const ReservationSummary = ({
  selectedDate,
  selectedStartTime,
  duration,
  pricePerHour,
  quote,
  addKit = false,
}) => {
  const fallbackSubtotal = (Number(pricePerHour) || 0) * duration;
  const subtotal = quote?.subtotal ?? fallbackSubtotal;
  const convenienceFee =
    quote?.convenienceFee ?? Math.round(fallbackSubtotal * 0.04);
  const kitFee = quote?.kitFee ?? (addKit ? 100 : 0);
  const total = quote?.total ?? subtotal + convenienceFee + kitFee;
  const hours = Array.isArray(quote?.hours) ? quote.hours : [];
  const deltaVsBase = quote?.deltaVsBase ?? 0;

  return (
    <div className="mt-6 rounded-2xl border border-tk-border bg-tk-surface-2 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Your Reservation</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-tk-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={14} className="text-tk-accent" />
              {format(selectedDate, "dd-MM-yyyy")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={14} className="text-tk-accent" />
              {selectedStartTime} – {getEndTime(selectedStartTime, duration)}
            </span>
            <span>
              {duration} hour{duration > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {deltaVsBase !== 0 && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              deltaVsBase > 0
                ? "bg-tk-accent-15 text-tk-accent"
                : "bg-tk-surface text-tk-accent"
            }`}
          >
            <Sparkles size={12} />
            {deltaVsBase > 0
              ? `Peak pricing +${formatInr(deltaVsBase)}`
              : `Off-peak saving ${formatInr(-deltaVsBase)}`}
          </span>
        )}
      </div>

      <div className="mt-4 space-y-1.5">
        {hours.length > 0 ? (
          hours.map((hour, index) => {
            const band = getBandInfo(hour.source, hour.band);
            return (
              <div
                key={`${hour.start || index}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-tk-border bg-tk-surface px-3 py-2 text-sm"
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {hour.startLabel} – {hour.endLabel}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      TONE_CHIP[band.tone] || TONE_CHIP.standard
                    }`}
                  >
                    {band.label}
                  </span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatInr(hour.price)}
                </span>
              </div>
            );
          })
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-tk-border bg-tk-surface px-3 py-2 text-sm">
            <span>
              {duration} hour{duration > 1 ? "s" : ""} ×{" "}
              {formatInr(pricePerHour)}
            </span>
            <span className="font-semibold tabular-nums">
              {formatInr(fallbackSubtotal)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-2 border-t border-tk-border pt-4 text-sm">
        <div className="flex justify-between text-tk-muted">
          <span>
            Pitch Fee ({duration} hr{duration > 1 ? "s" : ""})
          </span>
          <span className="tabular-nums">{formatInr(subtotal)}</span>
        </div>
        <div className="flex justify-between text-tk-muted">
          <span>Convenience Fee</span>
          <span className="tabular-nums">{formatInr(convenienceFee)}</span>
        </div>
        {kitFee > 0 && (
          <div className="flex justify-between text-tk-muted">
            <span>Equipment Kit</span>
            <span className="tabular-nums">{formatInr(kitFee)}</span>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-tk-border pt-2 text-base font-bold">
          <span className="inline-flex items-center gap-1.5">
            <IndianRupee size={15} className="text-tk-accent" />
            Total Payable
          </span>
          <span className="font-display text-xl text-tk-accent tabular-nums">
            {formatInr(total)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ReservationSummary;
