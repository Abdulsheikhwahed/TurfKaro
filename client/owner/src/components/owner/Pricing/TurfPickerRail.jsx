import { MapPin } from "lucide-react";
import { formatInr } from "@utils/pricing";

const TurfPickerRail = ({ turfs, selectedId, onSelect }) => (
  <section aria-label="Choose a turf">
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="tk-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-base-content/50">
        Choose a turf
      </h2>
      <span className="tk-mono text-[11px] text-base-content/45">
        {turfs.length} {turfs.length === 1 ? "venue" : "venues"}
      </span>
    </div>

    <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
      {turfs.map((turf) => {
        const selected = String(turf._id) === String(selectedId);
        const base = Number(turf.pricePerHour) || 0;
        const from = Number(turf.priceFrom ?? base);
        const to = Number(turf.priceTo ?? base);
        const peakOn = Boolean(turf.pricing?.peak?.enabled);
        const hourlyOn = Boolean(turf.pricing?.hourly?.enabled);

        return (
          <button
            key={turf._id}
            type="button"
            onClick={() => onSelect(turf._id)}
            aria-pressed={selected}
            className={`group relative flex w-[252px] shrink-0 items-center gap-3 rounded-md border p-2.5 text-left transition ${
              selected
                ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                : "border-base-content/10 bg-base-200 hover:border-primary/40 hover:bg-base-300/40"
            }`}
          >
            <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-base-content/10 bg-base-300">
              {turf.image ? (
                <img
                  src={turf.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <MapPin
                  size={18}
                  className="absolute inset-0 m-auto text-base-content/40"
                />
              )}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold leading-tight">
                {turf.name}
              </span>
              <span className="tk-mono mt-0.5 block truncate text-[11px] text-base-content/60 tabular-nums">
                {from === to
                  ? `${formatInr(from)}/hr`
                  : `${formatInr(from)} – ${formatInr(to)}/hr`}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-1">
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    peakOn
                      ? "bg-secondary/15 text-secondary"
                      : "bg-base-300/70 text-base-content/45"
                  }`}
                >
                  Peak {peakOn ? "On" : "Off"}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    hourlyOn
                      ? "bg-primary/15 text-primary"
                      : "bg-base-300/70 text-base-content/45"
                  }`}
                >
                  Hourly {hourlyOn ? "On" : "Off"}
                </span>
              </span>
            </span>

            {selected && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_2px_oklch(var(--p)/0.55)]"
              />
            )}
          </button>
        );
      })}
    </div>
  </section>
);

export default TurfPickerRail;
