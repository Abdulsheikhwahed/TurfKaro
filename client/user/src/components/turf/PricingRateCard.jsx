import { useMemo } from "react";
import {
  Clock,
  Flame,
  IndianRupee,
  MoonStar,
  PartyPopper,
  Sparkles,
  Sunrise,
  Table2,
  Zap,
} from "lucide-react";
import {
  formatInr,
  getBandInfo,
  getBandRate,
  getBandWindow,
  minutesToKey,
  parseClockToMinutes,
} from "../../utils/pricing";

const BANDS = [
  {
    key: "weekday-morning",
    title: "Weekday Mornings",
    days: "Mon – Fri",
    badge: "Off-Peak",
    icon: Sunrise,
    featured: false,
  },
  {
    key: "weekday-evening",
    title: "Weekday Evenings",
    days: "Mon – Fri",
    badge: "Peak",
    icon: MoonStar,
    featured: true,
  },
  {
    key: "weekend",
    title: "Weekends",
    days: "Sat – Sun",
    badge: "All day",
    icon: PartyPopper,
    featured: false,
  },
];

const PricingRateCard = ({
  turf,
  dayType = "weekday",
  selectedStartTime = null,
}) => {
  const selectedKey = useMemo(() => {
    const minutes = parseClockToMinutes(selectedStartTime);
    return minutes === null ? null : minutesToKey(minutes);
  }, [selectedStartTime]);

  const pricing = turf?.pricing;
  const peakOn = Boolean(pricing?.peak?.enabled);
  const hourlyOn = Boolean(pricing?.hourly?.enabled);
  const table = Array.isArray(turf?.priceTable) ? turf.priceTable : [];
  const customCount = table.filter(
    (row) =>
      row.weekday?.source === "hourly" || row.weekend?.source === "hourly"
  ).length;

  if (!peakOn && !hourlyOn) return null;
  if (table.length === 0) return null;

  return (
    <section
      id="rates"
      aria-label="Rates and pricing"
      className="relative mt-10 overflow-hidden rounded-3xl border border-tk-border bg-tk-surface-2 p-5 sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-40 blur-3xl"
        style={{
          background: "radial-gradient(circle, var(--tk-glow), transparent 68%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, var(--tk-accent), transparent 70%)",
        }}
      />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-tk-border bg-tk-surface px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-tk-accent">
              <Sparkles size={12} />
              Rates &amp; Pricing
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
              {peakOn && hourlyOn
                ? "Smart rates for every hour"
                : peakOn
                ? "Peak & Off-Peak pricing"
                : "Hour-by-hour pricing"}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-tk-muted">
              {peakOn && hourlyOn
                ? "Weekday mornings, weekday evenings and weekends have their own rates — and individual hours can be fine-tuned."
                : peakOn
                ? "Play for less in weekday mornings. Evenings and weekends are priced separately."
                : "Every hour has its own rate — pick the slot that fits your budget."}
            </p>
          </div>

          <div className="rounded-2xl border border-tk-border bg-tk-surface px-4 py-2.5 shadow-[0_10px_30px_-22px_var(--tk-glow)]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-tk-muted">
              Selected date
            </p>
            <p className="mt-0.5 font-display text-sm font-bold text-tk-accent">
              {dayType === "weekend"
                ? "Weekend rate active"
                : "Weekday rates active"}
            </p>
          </div>
        </div>

        {peakOn ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {BANDS.map((band) => {
              const Icon = band.icon;
              const rate = getBandRate(turf, band.key);
              const windowLabel = getBandWindow(turf, band.key);

              return (
                <article
                  key={band.key}
                  className={`group relative overflow-hidden rounded-2xl border p-4 transition-transform duration-300 hover:-translate-y-1 ${
                    band.featured ? "" : "border-tk-border bg-tk-surface"
                  }`}
                  style={
                    band.featured
                      ? {
                          borderColor:
                            "color-mix(in oklab, var(--tk-accent) 55%, var(--tk-border))",
                          background:
                            "linear-gradient(140deg, color-mix(in oklab, var(--tk-accent) 16%, var(--tk-surface)), var(--tk-surface) 62%)",
                          boxShadow: "0 20px 44px -26px var(--tk-glow)",
                        }
                      : undefined
                  }
                >
                  {band.featured && (
                    <span className="absolute right-3 top-3 rounded-full bg-tk-accent px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-tk-on-accent">
                      Peak
                    </span>
                  )}

                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                      band.featured
                        ? "border-transparent bg-tk-accent text-tk-on-accent"
                        : "border-tk-border bg-tk-accent-15 text-tk-accent"
                    }`}
                  >
                    <Icon size={18} />
                  </span>

                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-tk-muted">
                    {band.days}
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-bold leading-tight">
                    {band.title}
                  </h3>

                  <p className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-bold tracking-tight text-tk-accent tabular-nums">
                      {formatInr(rate)}
                    </span>
                    <span className="text-xs text-tk-muted">/hr</span>
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] text-tk-muted">
                    <Clock size={12} className="text-tk-accent" />
                    {windowLabel}
                  </p>

                  {!band.featured && (
                    <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-tk-border bg-tk-surface-2 px-2 py-0.5 text-[10px] font-semibold text-tk-muted">
                      {band.badge}
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-tk-border bg-tk-surface p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-tk-accent-15 text-tk-accent">
                <IndianRupee size={18} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-tk-muted">
                  Flat hourly rate
                </p>
                <p className="font-display text-sm font-semibold">
                  Same price for every slot
                </p>
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-tk-accent tabular-nums">
              {formatInr(getBandRate(turf, "weekend"))}
              <span className="text-xs font-normal text-tk-muted">/hr</span>
            </p>
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-tk-border bg-tk-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tk-accent-15 text-tk-accent">
                <Table2 size={17} />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold leading-tight">
                  Hour-by-Hour Price Table
                </h3>
                <p className="mt-0.5 text-xs text-tk-muted">
                  {hourlyOn && customCount > 0
                    ? `${customCount} custom hour${
                        customCount === 1 ? "" : "s"
                      } · the rest follow the band rate.`
                    : "Choose a slot and see the exact price before you book."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
              {peakOn && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full border border-tk-border bg-tk-surface-2 px-2 py-0.5 text-tk-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-tk-muted" />
                    Off-Peak
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-tk-accent-15 px-2 py-0.5 text-tk-accent">
                    <Flame size={11} />
                    Peak
                  </span>
                </>
              )}
              {hourlyOn && (
                <span className="inline-flex items-center gap-1 rounded-full bg-tk-accent-15 px-2 py-0.5 text-tk-accent">
                  <Zap size={11} />
                  Custom
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-tk-border">
            <div className="max-h-[430px] overflow-y-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 z-10 bg-tk-surface-2 text-[11px] uppercase tracking-wider text-tk-muted">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 font-semibold">
                      Time slot
                    </th>
                    <th
                      scope="col"
                      className={`px-3 py-2.5 font-semibold ${
                        dayType !== "weekend" ? "text-tk-accent" : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        Mon – Fri
                        {dayType !== "weekend" && (
                          <span className="h-1.5 w-1.5 rounded-full bg-tk-accent" />
                        )}
                      </span>
                    </th>
                    <th
                      scope="col"
                      className={`px-3 py-2.5 font-semibold ${
                        dayType === "weekend" ? "text-tk-accent" : ""
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        Sat – Sun
                        {dayType === "weekend" && (
                          <span className="h-1.5 w-1.5 rounded-full bg-tk-accent" />
                        )}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {table.map((row) => {
                    const isSelected = selectedKey && selectedKey === row.start;
                    const weekdayBand = getBandInfo(
                      row.weekday.source,
                      row.weekday.band
                    );
                    const weekendBand = getBandInfo(
                      row.weekend.source,
                      row.weekend.band
                    );
                    const cells = [
                      {
                        key: "weekday",
                        cell: row.weekday,
                        band: weekdayBand,
                        active: dayType !== "weekend",
                      },
                      {
                        key: "weekend",
                        cell: row.weekend,
                        band: weekendBand,
                        active: dayType === "weekend",
                      },
                    ];

                    return (
                      <tr
                        key={row.start}
                        className={`border-t border-tk-border transition-colors ${
                          isSelected
                            ? "bg-tk-accent-10"
                            : "hover:bg-tk-surface-2"
                        }`}
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            {isSelected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-tk-accent shadow-[0_0_8px_var(--tk-glow)]" />
                            )}
                            <span className="font-mono text-[12px] font-semibold tabular-nums">
                              {row.label}
                            </span>
                            <span className="hidden text-[11px] text-tk-muted sm:inline">
                              – {row.endLabel}
                            </span>
                          </div>
                        </td>

                        {cells.map(({ key, cell, band, active }) => (
                          <td key={key} className="px-3 py-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`font-display text-sm font-bold tabular-nums ${
                                  active || cell.source === "hourly"
                                    ? "text-tk-accent"
                                    : "text-tk-text"
                                }`}
                              >
                                {formatInr(cell.price)}
                              </span>
                              {cell.source === "hourly" ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-tk-accent-15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-tk-accent">
                                  <Zap size={9} />
                                  Custom
                                </span>
                              ) : (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                                    active
                                      ? "bg-tk-accent-15 text-tk-accent"
                                      : "bg-tk-surface-2 text-tk-muted"
                                  }`}
                                >
                                  {band.label}
                                </span>
                              )}
                            </div>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-tk-muted">
            {hourlyOn
              ? "Custom hours override the band rate. "
              : ""}
            Final total at checkout includes a 4% convenience fee and an optional
            equipment kit.
          </p>
        </div>
      </div>
    </section>
  );
};

export default PricingRateCard;
