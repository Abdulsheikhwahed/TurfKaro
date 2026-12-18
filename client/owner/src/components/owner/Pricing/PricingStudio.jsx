import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  CircleDollarSign,
  IndianRupee,
  Loader2,
  MapPin,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import useTurfPricing from "@hooks/owner/useTurfPricing";
import {
  basePriceOf,
  buildDraftFromTurf,
  draftPriceStats,
  formatInr,
  isDraftDirty,
  parseClockToMinutes,
  serializeDraft,
  validateDraft,
} from "@utils/pricing";
import PricingSkeleton from "./PricingSkeleton";
import TurfPickerRail from "./TurfPickerRail";
import PeakOffPeakCard from "./PeakOffPeakCard";
import HourlyPriceTable from "./HourlyPriceTable";
import RateHeatmap from "./RateHeatmap";

const SUMMARY_CARD =
  "flex h-full flex-col justify-between gap-2 rounded-md border border-t-2 border-base-content/10 bg-base-200 p-4";

const rateOr = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : fallback;
};

const PricingStudio = () => {
  const { turfs, loading, error, fetchTurfs, savePricing } = useTurfPricing();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(
    () => searchParams.get("turf") || null
  );
  const [draft, setDraft] = useState(null);
  const [draftSourceId, setDraftSourceId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (loading || turfs.length === 0) return;

    const hasSelected = turfs.some(
      (turf) => String(turf._id) === String(selectedId)
    );
    if (!hasSelected) {
      const requested = searchParams.get("turf");
      const requestedTurf = turfs.find(
        (turf) => String(turf._id) === String(requested)
      );
      const fallbackId = String((requestedTurf || turfs[0])._id);
      if (fallbackId !== String(selectedId)) {
        setSelectedId(fallbackId);
      }
      return;
    }

    if (String(draftSourceId) === String(selectedId)) return;
    const selected = turfs.find(
      (turf) => String(turf._id) === String(selectedId)
    );
    if (selected) {
      setDraft(buildDraftFromTurf(selected));
      setDraftSourceId(String(selected._id));
      setSaveError("");
    }
  }, [loading, turfs, selectedId, draftSourceId, searchParams]);

  const selectedTurf = useMemo(
    () =>
      turfs.find((turf) => String(turf._id) === String(selectedId)) || null,
    [turfs, selectedId]
  );

  const stats = useMemo(
    () =>
      selectedTurf && draft ? draftPriceStats(selectedTurf, draft) : null,
    [selectedTurf, draft]
  );

  const validation = useMemo(
    () =>
      draft
        ? validateDraft(draft)
        : { valid: false, errors: {}, message: "" },
    [draft]
  );

  const dirty = useMemo(
    () =>
      selectedTurf && draft ? isDraftDirty(selectedTurf, draft) : false,
    [selectedTurf, draft]
  );

  if (loading) return <PricingSkeleton />;

  if (error) {
    return (
      <div className="alert alert-error shadow-lg">
        <span>{error}</span>
        <button
          type="button"
          onClick={() => fetchTurfs()}
          className="btn btn-ghost btn-sm"
        >
          Try again
        </button>
      </div>
    );
  }

  if (turfs.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-base-content/10 bg-base-200 px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
          <MapPin size={22} />
        </span>
        <h1 className="tk-head text-xl font-semibold">No turfs to price yet</h1>
        <p className="max-w-md text-[13px] text-base-content/60">
          Add your first turf, then come back here to set peak &amp; off-peak
          bands and an hour-by-hour rate table.
        </p>
        <Link
          to="/owner/add-turf"
          className="mt-1 inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-content transition hover:brightness-95"
        >
          <Plus size={15} />
          Add Turf
        </Link>
      </div>
    );
  }

  if (!selectedTurf || !draft || !stats) {
    return <PricingSkeleton />;
  }

  const handleSelectTurf = (nextId) => {
    const id = String(nextId);
    if (id === String(selectedId)) return;
    const nextTurf = turfs.find((turf) => String(turf._id) === id);
    setSelectedId(id);
    setDraftSourceId(id);
    setDraft(nextTurf ? buildDraftFromTurf(nextTurf) : null);
    setSaveError("");
    setSearchParams({ turf: id }, { replace: true });
  };

  const handleReset = () => {
    setDraft(buildDraftFromTurf(selectedTurf));
    setSaveError("");
    toast.success("Reverted unsaved pricing changes");
  };

  const handleSave = async () => {
    if (saving) return;
    const check = validateDraft(draft);
    if (!check.valid) {
      toast.error(check.message || "Fix the highlighted fields first");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const payload = serializeDraft(selectedTurf, draft);
      const data = await savePricing(selectedTurf._id, payload);
      const updated = {
        ...selectedTurf,
        pricing: data.pricing,
        priceFrom: data.priceFrom,
        priceTo: data.priceTo,
      };
      setDraft(buildDraftFromTurf(updated));
      setDraftSourceId(String(selectedTurf._id));
      toast.success(data.message || "Pricing saved");
    } catch (err) {
      const message =
        err.response?.data?.message ||
        "Could not save pricing. Please try again.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleAutoFill = () => {
    const base = basePriceOf(selectedTurf);
    const morning = rateOr(draft.peak.weekdayMorning, base);
    const evening = rateOr(draft.peak.weekdayEvening, base);
    const eveningStartMins =
      parseClockToMinutes(draft.peak.eveningStart) ?? 17 * 60;
    setDraft((prev) => ({
      ...prev,
      hourly: {
        ...prev.hourly,
        slots: prev.hourly.slots.map((slot) => {
          const minutes = parseClockToMinutes(slot.start) ?? 0;
          return {
            ...slot,
            price: String(minutes >= eveningStartMins ? evening : morning),
          };
        }),
      },
    }));
  };

  const handleClearOverrides = () => {
    setDraft((prev) => ({
      ...prev,
      hourly: {
        ...prev.hourly,
        slots: prev.hourly.slots.map((slot) => ({ ...slot, price: "" })),
      },
    }));
  };

  const base = basePriceOf(selectedTurf);
  const baseDirty = dirty;
  const validationMessage = !validation.valid
    ? validation.message
    : "Save to publish on the player site";

  return (
    <div className="flex flex-col gap-6">
      {/* Page heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="tk-mono inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            <Sparkles size={12} />
            Dynamic Pricing Studio
          </span>
          <h1 className="tk-head mt-2 text-2xl font-semibold tracking-tight sm:text-[28px] sm:leading-[34px]">
            Peak Rates &amp; Hourly Pricing
          </h1>
          <p className="mt-0.5 max-w-2xl text-[13px] text-base-content/60">
            Set weekday morning, evening and weekend rates, then fine-tune the
            exact price of any hour. Changes go live on the player site as soon
            as you save.
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-md border border-success/25 bg-success/10 px-3 py-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
          </span>
          <span className="tk-mono text-[11px] font-semibold text-success">
            Live rate sync
          </span>
        </div>
      </section>

      <TurfPickerRail
        turfs={turfs}
        selectedId={selectedId}
        onSelect={handleSelectTurf}
      />

      {/* Summary strip */}
      <section
        aria-label="Pricing summary"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className={`${SUMMARY_CARD} border-t-primary`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Turf Base Rate
            </span>
            <IndianRupee size={16} className="text-primary" />
          </div>
          <p className="tk-head text-[26px] font-semibold leading-tight tracking-tight tabular-nums">
            {formatInr(base)}
            <span className="tk-mono text-xs font-normal text-base-content/50">
              {" "}
              /hr
            </span>
          </p>
          <p className="text-[12px] text-base-content/55">
            {selectedTurf.name}
          </p>
        </article>

        <article className={`${SUMMARY_CARD} border-t-secondary`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Hourly Price Range
            </span>
            <TrendingUp size={16} className="text-secondary" />
          </div>
          <p className="tk-head text-[22px] font-semibold leading-tight tracking-tight tabular-nums sm:text-[24px]">
            {formatInr(stats.priceFrom)}
            <span className="text-base-content/40"> – </span>
            {formatInr(stats.priceTo)}
          </p>
          <p className="text-[12px] text-base-content/55">
            lowest to highest slot price
          </p>
        </article>

        <article className={`${SUMMARY_CARD} border-t-warning`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Peak Premium
            </span>
            <CircleDollarSign size={16} className="text-warning" />
          </div>
          <p className="tk-head text-[26px] font-semibold leading-tight tracking-tight tabular-nums">
            {stats.peakDeltaPct === null
              ? "—"
              : `${stats.peakDeltaPct >= 0 ? "+" : ""}${stats.peakDeltaPct}%`}
          </p>
          <p className="text-[12px] text-base-content/55">
            {draft.peak.enabled
              ? "weekday evening vs morning"
              : "turn on peak pricing to compare"}
          </p>
        </article>

        <article className={`${SUMMARY_CARD} border-t-info`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-base-content/60">
              Active Pricing Mode
            </span>
            <Wallet size={16} className="text-info" />
          </div>
          <p className="tk-head text-[22px] font-semibold leading-tight tracking-tight sm:text-[24px]">
            {stats.modeLabel}
          </p>
          <p className="text-[12px] text-base-content/55 tabular-nums">
            {stats.customCount} custom hour
            {stats.customCount === 1 ? "" : "s"} configured
          </p>
        </article>
      </section>

      {/* Rate editors */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <PeakOffPeakCard
            turf={selectedTurf}
            draft={draft}
            errors={validation.errors}
            setDraft={setDraft}
          />
        </div>
        <div className="lg:col-span-7">
          <HourlyPriceTable
            draft={draft}
            rows={stats.rows}
            errors={validation.errors}
            setDraft={setDraft}
            customCount={stats.customCount}
            onAutoFill={handleAutoFill}
            onClearOverrides={handleClearOverrides}
          />
        </div>
      </div>

      <RateHeatmap rows={stats.rows} />

      {/* Sticky save bar */}
      <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-md border border-base-content/10 bg-base-200/95 p-3 shadow-xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded border ${
              baseDirty
                ? "border-warning/30 bg-warning/10 text-warning"
                : "border-success/30 bg-success/10 text-success"
            }`}
          >
            {baseDirty ? <PencilLine size={16} /> : <CheckCircle2 size={16} />}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {baseDirty ? "Unsaved pricing changes" : "Pricing is up to date"}
            </p>
            <p className="truncate text-[11px] text-base-content/55">
              {saveError ? (
                <span className="text-error">{saveError}</span>
              ) : baseDirty && !validation.valid ? (
                <span className="text-warning">{validationMessage}</span>
              ) : (
                <>
                  {selectedTurf.name} · {validationMessage}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={!baseDirty || saving}
            className="rounded border border-base-content/15 px-3 py-2 text-xs font-semibold text-base-content/75 transition hover:border-base-content/30 hover:text-base-content disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!baseDirty || saving || !validation.valid}
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-content transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save size={14} />
                Save Pricing
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PricingStudio;
