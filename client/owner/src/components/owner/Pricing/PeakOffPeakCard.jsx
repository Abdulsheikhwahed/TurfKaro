import { Info, MoonStar, PartyPopper, RotateCcw, SunMedium, Sunrise } from "lucide-react";
import {
  basePriceOf,
  formatInr,
  getEveningStartOptions,
  parseClockToMinutes,
  formatClockLabel,
} from "@utils/pricing";

const TILES = [
  {
    key: "weekdayMorning",
    title: "Weekday Morning",
    subtitle: "Mon – Fri · Off-Peak",
    chip: "Off-Peak",
    chipClass: "bg-warning/15 text-warning",
    icon: Sunrise,
    iconClass: "bg-warning/15 text-warning",
    tileClass: "border-warning/25 hover:border-warning/50",
    inputClass: "focus-within:border-warning",
  },
  {
    key: "weekdayEvening",
    title: "Weekday Evening",
    subtitle: "Mon – Fri · Peak",
    chip: "Peak",
    chipClass: "bg-secondary/15 text-secondary",
    icon: MoonStar,
    iconClass: "bg-secondary/15 text-secondary",
    tileClass: "border-secondary/25 hover:border-secondary/50",
    inputClass: "focus-within:border-secondary",
  },
  {
    key: "weekend",
    title: "Weekend",
    subtitle: "Sat – Sun · All day",
    chip: "Weekend",
    chipClass: "bg-primary/15 text-primary",
    icon: PartyPopper,
    iconClass: "bg-primary/15 text-primary",
    tileClass: "border-primary/25 hover:border-primary/50",
    inputClass: "focus-within:border-primary",
  },
];

const PeakOffPeakCard = ({ turf, draft, errors, setDraft }) => {
  const peak = draft.peak;
  const base = basePriceOf(turf);
  const options = getEveningStartOptions(turf);
  const eveningLabel = formatClockLabel(
    parseClockToMinutes(peak.eveningStart) ?? 1020
  );

  const updatePeak = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      peak: { ...prev.peak, [field]: value },
    }));
  };

  const matchBaseRate = () => {
    setDraft((prev) => ({
      ...prev,
      peak: {
        ...prev.peak,
        weekdayMorning: String(base),
        weekdayEvening: String(base),
        weekend: String(base),
      },
    }));
  };

  return (
    <section
      aria-label="Peak and off-peak rates"
      className={`flex h-full flex-col gap-4 rounded-md border border-t-2 bg-base-200 p-4 transition ${
        peak.enabled
          ? "border-base-content/10 border-t-secondary"
          : "border-base-content/10 border-t-base-content/20"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-secondary/25 bg-secondary/10 text-secondary">
            <SunMedium size={18} />
          </span>
          <div>
            <h2 className="tk-head text-lg font-semibold leading-tight">
              Peak &amp; Off-Peak Rates
            </h2>
            <p className="text-[13px] text-base-content/60">
              Different prices for weekday mornings, weekday evenings and
              weekends.
            </p>
          </div>
        </div>

        <label className="flex shrink-0 cursor-pointer items-center gap-2 pt-1">
          <span className="tk-mono text-[11px] font-semibold uppercase tracking-wide text-base-content/55">
            {peak.enabled ? "On" : "Off"}
          </span>
          <input
            type="checkbox"
            className="toggle toggle-secondary toggle-sm"
            checked={peak.enabled}
            onChange={(event) => updatePeak("enabled", event.target.checked)}
            aria-label="Enable peak and off-peak pricing"
          />
        </label>
      </div>

      {!peak.enabled && (
        <div className="flex items-start gap-2 rounded border border-base-content/10 bg-base-300/30 px-3 py-2 text-[12px] text-base-content/60">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            Peak pricing is off — players currently pay {formatInr(base)}/hr
            (unless an hourly override is active). Configure the bands below and
            switch it on when ready.
          </span>
        </div>
      )}

      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${
          peak.enabled ? "" : "opacity-80"
        }`}
      >
        {TILES.map((tile) => {
          const Icon = tile.icon;
          const error = errors[`peak.${tile.key}`];
          const coverage =
            tile.key === "weekdayMorning"
              ? `${turf.openTime} – ${eveningLabel}`
              : tile.key === "weekdayEvening"
              ? `${eveningLabel} – ${turf.closeTime}`
              : `${turf.openTime} – ${turf.closeTime}`;

          return (
            <div
              key={tile.key}
              className={`flex flex-col gap-2 rounded-lg border bg-gradient-to-br from-base-100/80 via-base-100/40 to-base-300/20 p-3 transition ${tile.tileClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded ${tile.iconClass}`}
                >
                  <Icon size={15} />
                </span>
                <span
                  className={`tk-mono rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tile.chipClass}`}
                >
                  {tile.chip}
                </span>
              </div>

              <div>
                <p className="text-[13px] font-semibold leading-tight">
                  {tile.title}
                </p>
                <p className="tk-mono mt-0.5 text-[10px] text-base-content/50">
                  {tile.subtitle}
                </p>
              </div>

              <label className="block">
                <span className="sr-only">{tile.title} rate</span>
                <span
                  className={`flex items-center rounded border bg-base-100 transition ${
                    error
                      ? "border-error"
                      : `border-base-content/15 ${tile.inputClass}`
                  }`}
                >
                  <span className="pl-2.5 text-sm font-semibold text-base-content/45">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    step="10"
                    inputMode="numeric"
                    value={peak[tile.key]}
                    onChange={(event) =>
                      updatePeak(tile.key, event.target.value)
                    }
                    aria-label={`${tile.title} rate per hour`}
                    aria-invalid={Boolean(error)}
                    className="tk-mono w-full min-w-0 bg-transparent px-1.5 py-2 text-lg font-semibold tabular-nums outline-none"
                  />
                  <span className="pr-2 text-[10px] font-medium text-base-content/45">
                    /hr
                  </span>
                </span>
                {error ? (
                  <span className="mt-1 block text-[11px] text-error">
                    {error}
                  </span>
                ) : (
                  <span className="tk-mono mt-1 block text-[10px] text-base-content/45">
                    {coverage}
                  </span>
                )}
              </label>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-base-content/10 bg-base-100/50 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <MoonStar size={15} className="mt-0.5 shrink-0 text-secondary" />
            <div>
              <p className="text-[13px] font-semibold">Evening starts at</p>
              <p className="text-[11px] text-base-content/55">
                Weekday slots starting at or after {eveningLabel} are billed at
                the evening (peak) rate. Weekends always use the weekend rate.
              </p>
            </div>
          </div>
          <select
            aria-label="Evening start time"
            value={peak.eveningStart}
            onChange={(event) =>
              updatePeak("eveningStart", event.target.value)
            }
            className="select select-bordered select-sm tk-mono w-full shrink-0 sm:w-auto"
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {errors["peak.eveningStart"] && (
          <p className="mt-2 text-[11px] text-error">
            {errors["peak.eveningStart"]}
          </p>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-base-content/10 pt-3">
        <p className="text-[11px] text-base-content/50">
          Base rate: <span className="tk-mono font-semibold">{formatInr(base)}/hr</span>
        </p>
        <button
          type="button"
          onClick={matchBaseRate}
          className="inline-flex items-center gap-1.5 rounded border border-base-content/15 px-2.5 py-1.5 text-[11px] font-semibold text-base-content/70 transition hover:border-primary hover:text-primary"
        >
          <RotateCcw size={13} />
          Match base rate
        </button>
      </div>
    </section>
  );
};

export default PeakOffPeakCard;
