// Client-side mirror of the server pricing rules, used by the Pricing & Rates
// studio for instant previews, validation and the weekly heatmap.

export const MAX_PRICE = 100000;
export const DEFAULT_EVENING_START = "17:00";

export const HEATMAP_DAYS = [
  { key: "mon", label: "Mon", weekend: false },
  { key: "tue", label: "Tue", weekend: false },
  { key: "wed", label: "Wed", weekend: false },
  { key: "thu", label: "Thu", weekend: false },
  { key: "fri", label: "Fri", weekend: false },
  { key: "sat", label: "Sat", weekend: true },
  { key: "sun", label: "Sun", weekend: true },
];

const pad2 = (value) => String(value).padStart(2, "0");

export const formatInr = (value) => {
  const number = Math.round(Number(value) || 0);
  return `₹${number.toLocaleString("en-IN")}`;
};

export const parseClockToMinutes = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isFinite(value)) {
    const rounded = Math.round(value);
    return ((rounded % 1440) + 1440) % 1440;
  }
  const raw = String(value).trim();
  if (!raw) return null;

  const twelveHour = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (twelveHour) {
    let hour = Number(twelveHour[1]);
    const minute = Number(twelveHour[2]);
    const period = twelveHour[3].toUpperCase();
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    hour %= 12;
    if (period === "PM") hour += 12;
    return hour * 60 + minute;
  }

  const twentyFourHour = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (twentyFourHour) {
    const hour = Number(twentyFourHour[1]);
    const minute = Number(twentyFourHour[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return hour * 60 + minute;
  }
  return null;
};

export const minutesToKey = (minutes) => {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(norm / 60))}:${pad2(norm % 60)}`;
};

export const formatClockLabel = (minutes) => {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(norm / 60);
  const minute = norm % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${pad2(hour12)}:${pad2(minute)} ${period}`;
};

// Compact label for the heatmap column headers: "12P", "1P", "6A".
export const formatShortHour = (minutes) => {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(norm / 60);
  const period = hour24 >= 12 ? "p" : "a";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const suffix = norm % 60 ? `:${pad2(norm % 60)}` : "";
  return `${hour12}${suffix}${period}`;
};

const openingRange = (turf) => {
  const open = parseClockToMinutes(turf?.openTime);
  const rawClose = parseClockToMinutes(turf?.closeTime);
  if (open === null || rawClose === null) return null;
  let close = rawClose;
  if (close <= open) close += 1440;
  return { open, close };
};

export const getSlotStarts = (turf) => {
  const range = openingRange(turf);
  if (!range) return [];
  const starts = [];
  let cursor = range.open;
  while (cursor < range.close && starts.length < 48) {
    const minutes = cursor % 1440;
    starts.push({
      minutes,
      key: minutesToKey(minutes),
      label: formatClockLabel(minutes),
      endLabel: formatClockLabel(minutes + 60),
    });
    cursor += 60;
  }
  if (starts.length === 0) {
    const minutes = range.open % 1440;
    starts.push({
      minutes,
      key: minutesToKey(minutes),
      label: formatClockLabel(minutes),
      endLabel: formatClockLabel(minutes + 60),
    });
  }
  return starts;
};

export const getEveningStartOptions = (turf) => {
  const range = openingRange(turf);
  if (!range) return [];
  const first = Math.ceil(range.open / 60) * 60;
  const last = Math.floor(range.close / 60) * 60;
  const options = [];
  for (let cursor = first; cursor <= last && options.length < 24; cursor += 60) {
    const minutes = cursor % 1440;
    options.push({
      value: minutesToKey(minutes),
      label: formatClockLabel(minutes),
    });
  }
  if (options.length === 0) {
    options.push({
      value: minutesToKey(range.open % 1440),
      label: formatClockLabel(range.open),
    });
  }
  return options;
};

export const defaultEveningStart = (turf) => {
  const options = getEveningStartOptions(turf);
  if (options.length === 0) return DEFAULT_EVENING_START;
  if (options.some((option) => option.value === DEFAULT_EVENING_START)) {
    return DEFAULT_EVENING_START;
  }
  const defaultMinutes = parseClockToMinutes(DEFAULT_EVENING_START);
  const lastMinutes = parseClockToMinutes(options[options.length - 1].value);
  if (defaultMinutes > lastMinutes) {
    return options[options.length - 1].value;
  }
  return options[0].value;
};

export const basePriceOf = (turf) => {
  const value = Number(turf?.pricePerHour);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
};

const positiveNumber = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : fallback;
};

// Builds the editable draft (string inputs) for a turf.
export const buildDraftFromTurf = (turf) => {
  const base = basePriceOf(turf);
  const stored = turf?.pricing || {};
  const peak = stored.peak || {};
  const hourly = stored.hourly || {};
  const optionValues = getEveningStartOptions(turf).map((option) => option.value);
  const storedEvening = peak.eveningStart ? minutesToKey(parseClockToMinutes(peak.eveningStart) ?? 0) : "";
  const eveningStart =
    parseClockToMinutes(peak.eveningStart) !== null && optionValues.includes(storedEvening)
      ? storedEvening
      : defaultEveningStart(turf);

  const overrideByStart = new Map();
  for (const row of Array.isArray(hourly.slots) ? hourly.slots : []) {
    const minutes = parseClockToMinutes(row?.start);
    const price = Number(row?.price);
    if (minutes !== null && Number.isFinite(price) && price > 0) {
      overrideByStart.set(minutesToKey(minutes), Math.round(price));
    }
  }

  return {
    peak: {
      enabled: Boolean(peak.enabled),
      weekdayMorning: String(positiveNumber(peak.weekdayMorning, base)),
      weekdayEvening: String(positiveNumber(peak.weekdayEvening, base)),
      weekend: String(positiveNumber(peak.weekend, base)),
      eveningStart,
    },
    hourly: {
      enabled: Boolean(hourly.enabled),
      slots: getSlotStarts(turf).map((slot) => ({
        start: slot.key,
        label: slot.label,
        endLabel: slot.endLabel,
        price: overrideByStart.has(slot.key) ? String(overrideByStart.get(slot.key)) : "",
      })),
    },
  };
};

export const serializeDraft = (turf, draft) => {
  const base = basePriceOf(turf);
  const peak = draft?.peak || {};
  const hourly = draft?.hourly || {};
  return {
    peak: {
      enabled: Boolean(peak.enabled),
      weekdayMorning: positiveNumber(peak.weekdayMorning, base),
      weekdayEvening: positiveNumber(peak.weekdayEvening, base),
      weekend: positiveNumber(peak.weekend, base),
      eveningStart: peak.eveningStart || defaultEveningStart(turf),
    },
    hourly: {
      enabled: Boolean(hourly.enabled),
      slots: (hourly.slots || [])
        .filter((slot) => {
          const value = Number(slot.price);
          return String(slot.price ?? "").trim() !== "" && Number.isFinite(value) && value > 0;
        })
        .map((slot) => ({ start: slot.start, price: Math.round(Number(slot.price)) })),
    },
  };
};

export const isDraftDirty = (turf, draft) => {
  const baseline = serializeDraft(turf, buildDraftFromTurf(turf));
  const current = serializeDraft(turf, draft);
  return JSON.stringify(baseline) !== JSON.stringify(current);
};

export const validateDraft = (draft) => {
  const errors = {};
  const checkPrice = (raw, key, required) => {
    const text = String(raw ?? "").trim();
    if (text === "") {
      if (required) errors[key] = "Required";
      return;
    }
    const value = Number(text);
    if (!Number.isFinite(value) || value <= 0) {
      errors[key] = "Enter a positive amount";
    } else if (value > MAX_PRICE) {
      errors[key] = `Maximum ${formatInr(MAX_PRICE)}`;
    } else if (Math.round(value) !== value) {
      errors[key] = "Use whole rupees";
    }
  };

  const peak = draft?.peak || {};
  const required = Boolean(peak.enabled);
  checkPrice(peak.weekdayMorning, "peak.weekdayMorning", required);
  checkPrice(peak.weekdayEvening, "peak.weekdayEvening", required);
  checkPrice(peak.weekend, "peak.weekend", required);
  if (!peak.eveningStart) errors["peak.eveningStart"] = "Choose an evening start time";

  for (const slot of draft?.hourly?.slots || []) {
    checkPrice(slot.price, `hourly.${slot.start}`, false);
  }

  const messages = Object.values(errors);
  return {
    valid: messages.length === 0,
    errors,
    message: messages[0] || "",
  };
};

const buildPreviewConfig = (turf, draft) => {
  const base = basePriceOf(turf);
  const peak = draft?.peak || {};
  const hourly = draft?.hourly || {};
  const hourlyMap = new Map();
  for (const slot of hourly.slots || []) {
    const value = Number(slot.price);
    if (String(slot.price ?? "").trim() === "" || !Number.isFinite(value) || value <= 0) continue;
    hourlyMap.set(slot.start, Math.round(value));
  }
  return {
    base,
    peakEnabled: Boolean(peak.enabled),
    rates: {
      "weekday-morning": positiveNumber(peak.weekdayMorning, base),
      "weekday-evening": positiveNumber(peak.weekdayEvening, base),
      weekend: positiveNumber(peak.weekend, base),
    },
    eveningStartMins:
      parseClockToMinutes(peak.eveningStart) ??
      parseClockToMinutes(defaultEveningStart(turf)) ??
      1020,
    hourlyEnabled: Boolean(hourly.enabled),
    hourlyMap,
  };
};

export const resolveDraftSlot = (turf, draft, minutes, isWeekend) => {
  const config = buildPreviewConfig(turf, draft);
  const key = minutesToKey(minutes);
  const band = isWeekend
    ? "weekend"
    : minutes >= config.eveningStartMins
    ? "weekday-evening"
    : "weekday-morning";
  if (config.hourlyEnabled && config.hourlyMap.has(key)) {
    return { price: config.hourlyMap.get(key), source: "hourly", band };
  }
  if (config.peakEnabled) {
    return { price: config.rates[band], source: "peak", band };
  }
  return { price: config.base, source: "base", band };
};

export const buildDraftPriceTable = (turf, draft) => {
  const config = buildPreviewConfig(turf, draft);
  return getSlotStarts(turf).map((slot) => {
    const weekday = resolveDraftSlot(turf, draft, slot.minutes, false);
    const weekend = resolveDraftSlot(turf, draft, slot.minutes, true);
    const hourlyActive = config.hourlyEnabled && config.hourlyMap.has(slot.key);
    return {
      ...slot,
      start: slot.key,
      weekday,
      weekend,
      hourlyActive,
      customPrice: hourlyActive ? config.hourlyMap.get(slot.key) : null,
    };
  });
};

export const draftPriceStats = (turf, draft) => {
  const rows = buildDraftPriceTable(turf, draft);
  const prices = [];
  for (const row of rows) {
    prices.push(row.weekday.price, row.weekend.price);
  }
  const base = basePriceOf(turf);
  const priceFrom = prices.length ? Math.min(...prices) : base;
  const priceTo = prices.length ? Math.max(...prices) : base;
  const peak = draft?.peak || {};
  const morning = positiveNumber(peak.weekdayMorning, base);
  const evening = positiveNumber(peak.weekdayEvening, base);
  const peakDeltaPct =
    peak.enabled && morning > 0
      ? Math.round(((evening - morning) / morning) * 100)
      : null;
  const customCount = (draft?.hourly?.slots || []).filter((slot) => {
    const value = Number(slot.price);
    return String(slot.price ?? "").trim() !== "" && Number.isFinite(value) && value > 0;
  }).length;
  const modeLabel =
    peak.enabled && draft?.hourly?.enabled
      ? "Peak + Hourly"
      : peak.enabled
      ? "Peak & Off-Peak"
      : draft?.hourly?.enabled
      ? "Hourly Table"
      : "Flat Rate";

  return {
    rows,
    priceFrom,
    priceTo,
    peakDeltaPct,
    customCount,
    modeLabel,
  };
};

export const bandLabel = (source, band) => {
  if (source === "hourly") return "Custom";
  if (source === "peak") {
    if (band === "weekend") return "Weekend";
    if (band === "weekday-evening") return "Peak";
    return "Off-Peak";
  }
  return "Standard";
};
