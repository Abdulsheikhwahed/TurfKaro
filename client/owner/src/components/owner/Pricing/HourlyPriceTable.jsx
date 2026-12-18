import {
  Clock4,
  Eraser,
  Info,
  Table2,
  Wand2,
  X,
} from "lucide-react";
import { bandLabel, formatInr } from "@utils/pricing";

const HourlyPriceTable = ({
  draft,
  rows,
  errors,
  setDraft,
  customCount,
  onAutoFill,
  onClearOverrides,
}) => {
  const hourlyEnabled = draft.hourly.enabled;

  const updateSlotPrice = (start, value) => {
    setDraft((prev) => ({
      ...prev,
      hourly: {
        ...prev.hourly,
        slots: prev.hourly.slots.map((slot) =>
          slot.start === start ? { ...slot, price: value } : slot
        ),
      },
    }));
  };

  const toggleHourly = (enabled) => {
    setDraft((prev) => ({
      ...prev,
      hourly: { ...prev.hourly, enabled },
    }));
  };

  const priceByStart = new Map(
    draft.hourly.slots.map((slot) => [slot.start, slot.price])
  );

  return (
    <section
      aria-label="Hour-by-hour price table"
      className={`flex h-full flex-col gap-4 rounded-md border border-t-2 bg-base-200 p-4 transition ${
        hourlyEnabled
          ? "border-base-content/10 border-t-primary"
          : "border-base-content/10 border-t-base-content/20"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-primary/25 bg-primary/10 text-primary">
            <Table2 size={18} />
          </span>
          <div>
            <h2 className="tk-head text-lg font-semibold leading-tight">
              Hour-by-Hour Price Table
            </h2>
            <p className="text-[13px] text-base-content/60">
              Override any hour with its own price. Empty rows inherit the
              Peak &amp; Off-Peak band rate.
            </p>
          </div>
        </div>

        <label className="flex shrink-0 cursor-pointer items-center gap-2 pt-1">
          <span className="tk-mono text-[11px] font-semibold uppercase tracking-wide text-base-content/55">
            {hourlyEnabled ? "On" : "Off"}
          </span>
          <input
            type="checkbox"
            className="toggle toggle-primary toggle-sm"
            checked={hourlyEnabled}
            onChange={(event) => toggleHourly(event.target.checked)}
            aria-label="Enable custom hourly pricing"
          />
        </label>
      </div>

      {!hourlyEnabled && (
        <div className="flex items-start gap-2 rounded border border-base-content/10 bg-base-300/30 px-3 py-2 text-[12px] text-base-content/60">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            Custom hourly pricing is off — every slot charges its Peak &amp;
            Off-Peak band rate (or the base rate when peak pricing is also off).
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onAutoFill}
          className="inline-flex items-center gap-1.5 rounded border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[11px] font-semibold text-primary transition hover:border-primary"
        >
          <Wand2 size={13} />
          Auto-fill from bands
        </button>
        <button
          type="button"
          onClick={onClearOverrides}
          disabled={customCount === 0}
          className="inline-flex items-center gap-1.5 rounded border border-base-content/15 px-2.5 py-1.5 text-[11px] font-semibold text-base-content/65 transition hover:border-base-content/30 hover:text-base-content disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Eraser size={13} />
          Clear all custom prices
        </button>
        <span className="tk-mono ml-auto inline-flex items-center gap-1.5 text-[11px] text-base-content/50">
          <Clock4 size={13} />
          {rows.length} hourly slots
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-base-content/10">
        <table className="table table-sm w-full min-w-[560px]">
          <thead>
            <tr>
              <th className="w-[30%]">Time slot</th>
              <th className="w-[32%]">Your price (₹/hr)</th>
              <th>Players pay · Mon–Fri / Sat–Sun</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const rawPrice = priceByStart.get(row.start) ?? "";
              const hasInput = String(rawPrice).trim() !== "";
              const error = errors[`hourly.${row.start}`];

              return (
                <tr
                  key={row.start}
                  className={
                    row.hourlyActive
                      ? "bg-primary/5"
                      : hasInput
                      ? "bg-base-300/20"
                      : undefined
                  }
                >
                  <td>
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          row.hourlyActive
                            ? "bg-primary"
                            : row.weekday.source === "peak" &&
                              row.weekday.band === "weekday-evening"
                            ? "bg-secondary"
                            : row.weekday.source === "peak"
                            ? "bg-warning"
                            : "bg-base-content/25"
                        }`}
                      />
                      <span className="font-semibold">{row.label}</span>
                      <span className="text-base-content/35">–</span>
                      <span className="text-base-content/60">{row.endLabel}</span>
                    </div>
                  </td>

                  <td>
                    <div className="flex items-center gap-1.5">
                      <div
                        className={`flex w-32 items-center rounded border bg-base-100 transition ${
                          error
                            ? "border-error"
                            : "border-base-content/15 focus-within:border-primary"
                        }`}
                      >
                        <span className="pl-2 text-xs text-base-content/45">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="1"
                          max="100000"
                          step="10"
                          inputMode="numeric"
                          value={rawPrice}
                          onChange={(event) =>
                            updateSlotPrice(row.start, event.target.value)
                          }
                          placeholder="Auto"
                          aria-label={`Custom hourly price for ${row.label}`}
                          aria-invalid={Boolean(error)}
                          className="tk-mono w-full min-w-0 bg-transparent px-1.5 py-1.5 text-[13px] font-semibold tabular-nums outline-none placeholder:font-normal placeholder:text-base-content/35"
                        />
                      </div>
                      {hasInput ? (
                        <button
                          type="button"
                          onClick={() => updateSlotPrice(row.start, "")}
                          aria-label={`Clear custom price for ${row.label}`}
                          title="Reset this hour to Auto"
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-base-content/15 text-base-content/50 transition hover:border-error hover:text-error"
                        >
                          <X size={13} />
                        </button>
                      ) : null}
                      <span
                        className={`tk-mono rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          row.hourlyActive
                            ? "bg-primary/15 text-primary"
                            : hasInput
                            ? "bg-warning/15 text-warning"
                            : "bg-base-300/60 text-base-content/45"
                        }`}
                      >
                        {row.hourlyActive ? "Custom" : hasInput ? "Saved" : "Auto"}
                      </span>
                    </div>
                    {error && (
                      <p className="mt-1 text-[11px] text-error">{error}</p>
                    )}
                  </td>

                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="tk-mono inline-flex items-center gap-1 rounded bg-base-300/60 px-1.5 py-0.5 text-[11px] tabular-nums">
                        <span className="text-[10px] text-base-content/50">Mon–Fri</span>
                        <strong>{formatInr(row.weekday.price)}</strong>
                      </span>
                      <span className="tk-mono inline-flex items-center gap-1 rounded bg-secondary/10 px-1.5 py-0.5 text-[11px] tabular-nums">
                        <span className="text-[10px] text-base-content/50">Sat–Sun</span>
                        <strong>{formatInr(row.weekend.price)}</strong>
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-base-content/45">
                      {row.hourlyActive
                        ? "Custom hour rate applies every day"
                        : hasInput
                        ? "Override saved — turn on hourly pricing to apply it"
                        : `Auto · inherits ${bandLabel(
                            row.weekday.source,
                            row.weekday.band
                          )} / ${bandLabel(
                            row.weekend.source,
                            row.weekend.band
                          )}`}
                    </p>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-auto text-[11px] text-base-content/50">
        Tip: custom hourly prices apply to every day of the week for that hour.
        Leave a row empty to let the band rate handle it automatically.
      </p>
    </section>
  );
};

export default HourlyPriceTable;
