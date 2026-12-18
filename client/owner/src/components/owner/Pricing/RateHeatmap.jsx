import { Fragment } from "react";
import { Flame } from "lucide-react";
import {
  HEATMAP_DAYS,
  bandLabel,
  formatInr,
  formatShortHour,
} from "@utils/pricing";

const RateHeatmap = ({ rows }) => {
  if (!rows || rows.length === 0) return null;

  const prices = [];
  for (const row of rows) {
    prices.push(row.weekday.price, row.weekend.price);
  }
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const spread = max - min;

  return (
    <section
      aria-label="Weekly rate heatmap"
      className="flex flex-col gap-3 rounded-md border border-primary/20 bg-base-200 p-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-primary/25 bg-gradient-to-br from-primary/20 to-secondary/20 text-primary">
            <Flame size={18} />
          </span>
          <div>
            <h2 className="tk-head text-lg font-semibold leading-tight">
              Weekly Rate Heatmap
            </h2>
            <p className="text-[13px] text-base-content/60">
              Every hour of the week at a glance. Darker cells mean a higher
              price.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start rounded border border-base-content/10 bg-base-100/60 px-2.5 py-1.5">
          <span className="tk-mono text-[10px] text-base-content/50">
            {formatInr(min)}
          </span>
          <span
            aria-hidden="true"
            className="h-2 w-20 rounded-full"
            style={{
              background:
                "linear-gradient(90deg, oklch(var(--p) / 0.12), oklch(var(--p) / 0.45), oklch(var(--p) / 0.78))",
            }}
          />
          <span className="tk-mono text-[10px] text-base-content/50">
            {formatInr(max)}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px]">
          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `64px repeat(${rows.length}, minmax(0, 1fr))`,
            }}
          >
            <div />
            {rows.map((row) => (
              <div
                key={`head-${row.start}`}
                className="tk-mono text-center text-[10px] font-semibold uppercase tracking-wide text-base-content/45"
                title={`${row.label} – ${row.endLabel}`}
              >
                {formatShortHour(row.minutes)}
              </div>
            ))}

            {HEATMAP_DAYS.map((day) => (
              <Fragment key={day.key}>
                <div
                  className={`tk-mono flex items-center gap-1.5 text-[11px] font-semibold ${
                    day.weekend ? "text-secondary" : "text-base-content/70"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      day.weekend ? "bg-secondary" : "bg-primary/60"
                    }`}
                  />
                  {day.label}
                </div>

                {rows.map((row) => {
                  const cell = day.weekend ? row.weekend : row.weekday;
                  const ratio = spread > 0 ? (cell.price - min) / spread : 0;
                  const alpha = 0.1 + ratio * 0.62;
                  const color = day.weekend ? "var(--s)" : "var(--p)";
                  const label = bandLabel(cell.source, cell.band);

                  return (
                    <div
                      key={`${day.key}-${row.start}`}
                      title={`${day.label} ${row.label} – ${row.endLabel}: ${formatInr(
                        cell.price
                      )} (${label})`}
                      className="flex h-9 items-center justify-center rounded border border-base-content/5 font-mono text-[10px] font-semibold tabular-nums transition-transform duration-150 hover:z-10 hover:scale-[1.07] hover:border-base-content/30 sm:text-[11px]"
                      style={{
                        backgroundColor: `oklch(${color} / ${alpha.toFixed(2)})`,
                      }}
                    >
                      {formatInr(cell.price)}
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-base-content/10 pt-3 text-[11px] text-base-content/55">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: "oklch(var(--p) / 0.35)" }}
          />
          Weekday
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: "oklch(var(--s) / 0.35)" }}
          />
          Weekend
        </span>
        <span className="ml-auto">
          Weekend rows always price from the Weekend band unless a custom hour
          overrides that slot.
        </span>
      </div>
    </section>
  );
};

export default RateHeatmap;
