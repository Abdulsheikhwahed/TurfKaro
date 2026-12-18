// Turf pricing engine shared by owner pricing controls, public turf listings
// and the booking endpoints. All money values are whole rupees.

export const MAX_PRICE = 100000;
export const CONVENIENCE_FEE_RATE = 0.04;
export const KIT_FEE = 100;
export const DEFAULT_EVENING_START_MINUTES = 17 * 60;
export const DEFAULT_EVENING_START_KEY = "17:00";

const pad2 = (value) => String(value).padStart(2, "0");

// Accepts "06:00 PM", "6:30 PM", "18:00" or minutes and returns minutes since
// midnight (0-1439), or null when the value cannot be parsed.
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

// "06:00 PM" — matches date-fns "hh:mm a" used across the client.
export const formatClockLabel = (minutes) => {
  const norm = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(norm / 60);
  const minute = norm % 60;
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${pad2(hour12)}:${pad2(minute)} ${period}`;
};

const openingRange = (turf) => {
  const open = parseClockToMinutes(turf?.openTime);
  const rawClose = parseClockToMinutes(turf?.closeTime);
  if (open === null || rawClose === null) return null;
  let close = rawClose;
  if (close <= open) close += 1440;
  return { open, close };
};

// Hourly start times between opening and closing, advancing one hour at a time
// (same cadence as the player slot picker).
export const getSlotStarts = (turf) => {
  const range = openingRange(turf);
  if (!range) return [];
  const starts = [];
  let cursor = range.open;
  while (cursor < range.close && starts.length < 48) {
    starts.push(cursor % 1440);
    cursor += 60;
  }
  if (starts.length === 0) starts.push(range.open % 1440);
  return starts;
};

const validDateString = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

export const getDayOfWeek = (dateStr) => {
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.getUTCDay();
};

export const isWeekendDate = (dateStr) => {
  const day = getDayOfWeek(dateStr);
  return day === 0 || day === 6;
};

// Whole hours between opening and closing — the choices for "evening starts at".
export const getEveningStartOptions = (turf) => {
  const range = openingRange(turf);
  if (!range) return [];
  const first = Math.ceil(range.open / 60) * 60;
  const last = Math.floor(range.close / 60) * 60;
  const options = [];
  for (let cursor = first; cursor <= last && options.length < 24; cursor += 60) {
    options.push(cursor % 1440);
  }
  if (options.length === 0) options.push(range.open % 1440);
  return options;
};

export const getDefaultEveningStart = (turf) => {
  const options = getEveningStartOptions(turf);
  if (options.length === 0) return DEFAULT_EVENING_START_MINUTES;
  if (options.includes(DEFAULT_EVENING_START_MINUTES)) {
    return DEFAULT_EVENING_START_MINUTES;
  }
  const last = options[options.length - 1];
  if (DEFAULT_EVENING_START_MINUTES > last) return last;
  return options[0];
};

const numOr = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : fallback;
};

// Turns whatever is stored on the turf into a complete pricing configuration
// with safe fallbacks for legacy turfs.
export const resolvePricingConfig = (turf) => {
  const base = Math.max(0, Math.round(Number(turf?.pricePerHour) || 0));
  const stored = turf?.pricing || {};
  const peak = stored.peak || {};
  const hourly = stored.hourly || {};

  const eveningStartMins =
    parseClockToMinutes(peak.eveningStart) ??
    parseClockToMinutes(minutesToKey(getDefaultEveningStart(turf))) ??
    DEFAULT_EVENING_START_MINUTES;

  const allowedStarts = new Set(getSlotStarts(turf).map((minutes) => minutesToKey(minutes)));
  const hourlyMap = new Map();
  for (const row of Array.isArray(hourly.slots) ? hourly.slots : []) {
    const minutes = parseClockToMinutes(row?.start);
    const price = Number(row?.price);
    if (minutes === null || !Number.isFinite(price) || price <= 0) continue;
    const key = minutesToKey(minutes);
    if (allowedStarts.size > 0 && !allowedStarts.has(key)) continue;
    hourlyMap.set(key, Math.round(price));
  }

  return {
    base,
    peakEnabled: Boolean(peak.enabled),
    rates: {
      "weekday-morning": numOr(peak.weekdayMorning, base),
      "weekday-evening": numOr(peak.weekdayEvening, base),
      weekend: numOr(peak.weekend, base),
    },
    eveningStartMins,
    hourlyEnabled: Boolean(hourly.enabled),
    hourlyMap,
  };
};

export const bandForSlot = (minutes, isWeekend, eveningStartMins) => {
  if (isWeekend) return "weekend";
  return minutes >= eveningStartMins ? "weekday-evening" : "weekday-morning";
};

export const resolveSlotPrice = (config, minutes, isWeekend) => {
  const key = minutesToKey(minutes);
  const band = bandForSlot(minutes, isWeekend, config.eveningStartMins);
  if (config.hourlyEnabled && config.hourlyMap.has(key)) {
    return { price: config.hourlyMap.get(key), source: "hourly", band };
  }
  if (config.peakEnabled) {
    return { price: config.rates[band], source: "peak", band };
  }
  return { price: config.base, source: "base", band };
};

export const buildPriceTable = (turf) => {
  const config = resolvePricingConfig(turf);
  return getSlotStarts(turf).map((minutes) => ({
    start: minutesToKey(minutes),
    label: formatClockLabel(minutes),
    endLabel: formatClockLabel(minutes + 60),
    minutes,
    weekday: resolveSlotPrice(config, minutes, false),
    weekend: resolveSlotPrice(config, minutes, true),
  }));
};

export const buildDayPrices = (turf, dateStr) => {
  const config = resolvePricingConfig(turf);
  const weekend = isWeekendDate(dateStr);
  return getSlotStarts(turf).map((minutes) => {
    const resolved = resolveSlotPrice(config, minutes, weekend);
    return {
      start: minutesToKey(minutes),
      label: formatClockLabel(minutes),
      endLabel: formatClockLabel(minutes + 60),
      minutes,
      price: resolved.price,
      source: resolved.source,
      band: resolved.band,
    };
  });
};

export const getPriceRange = (turf) => {
  const base = Math.max(0, Math.round(Number(turf?.pricePerHour) || 0));
  const table = buildPriceTable(turf);
  const prices = [];
  for (const row of table) {
    prices.push(row.weekday.price, row.weekend.price);
  }
  if (prices.length === 0) return { priceFrom: base, priceTo: base };
  return { priceFrom: Math.min(...prices), priceTo: Math.max(...prices) };
};

const validatePrice = (raw, label, { required, fallback }) => {
  if (raw === "" || raw === null || raw === undefined) {
    if (required) throw new Error(`${label} is required`);
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive amount`);
  }
  if (value > MAX_PRICE) {
    throw new Error(`${label} cannot exceed ₹${MAX_PRICE.toLocaleString("en-IN")}`);
  }
  return Math.round(value);
};

// Validates and normalizes the owner's pricing payload before saving.
export const normalizePricingInput = (input, turf) => {
  if (!input || typeof input !== "object") {
    throw new Error("Pricing details are required");
  }
  const base = Math.max(0, Math.round(Number(turf?.pricePerHour) || 0));
  const peakInput = input.peak && typeof input.peak === "object" ? input.peak : {};
  const hourlyInput = input.hourly && typeof input.hourly === "object" ? input.hourly : {};
  const peakEnabled = peakInput.enabled === true || peakInput.enabled === "true";

  const weekdayMorning = validatePrice(peakInput.weekdayMorning, "Weekday morning rate", {
    required: peakEnabled,
    fallback: base,
  });
  const weekdayEvening = validatePrice(peakInput.weekdayEvening, "Weekday evening rate", {
    required: peakEnabled,
    fallback: base,
  });
  const weekend = validatePrice(peakInput.weekend, "Weekend rate", {
    required: peakEnabled,
    fallback: base,
  });

  const optionKeys = getEveningStartOptions(turf).map((minutes) => minutesToKey(minutes));
  let eveningStart;
  if (peakInput.eveningStart === "" || peakInput.eveningStart === null || peakInput.eveningStart === undefined) {
    eveningStart = minutesToKey(getDefaultEveningStart(turf));
  } else {
    const minutes = parseClockToMinutes(peakInput.eveningStart);
    if (minutes === null || minutes % 60 !== 0) {
      throw new Error("Evening start must be a whole hour");
    }
    const key = minutesToKey(minutes);
    if (optionKeys.length > 0 && !optionKeys.includes(key)) {
      throw new Error("Evening start must fall between the turf's opening and closing hours");
    }
    eveningStart = key;
  }

  const slotOrder = getSlotStarts(turf).map((minutes) => minutesToKey(minutes));
  const allowed = new Set(slotOrder);
  const rawSlots = Array.isArray(hourlyInput.slots) ? hourlyInput.slots : [];
  const seen = new Set();
  const slots = [];

  for (const row of rawSlots) {
    if (!row || row.start === null || row.start === undefined || row.start === "") continue;
    const minutes = parseClockToMinutes(row.start);
    if (minutes === null) {
      throw new Error("Every hourly row needs a valid start time");
    }
    const key = minutesToKey(minutes);
    if (!allowed.has(key)) {
      throw new Error(`${formatClockLabel(minutes)} is outside this turf's opening hours`);
    }
    if (seen.has(key)) {
      throw new Error(`Duplicate hourly price for ${formatClockLabel(minutes)}`);
    }
    seen.add(key);
    const price = validatePrice(row.price, `Price for ${formatClockLabel(minutes)}`, {
      required: false,
      fallback: null,
    });
    if (price !== null) slots.push({ start: key, price });
  }

  slots.sort((a, b) => slotOrder.indexOf(a.start) - slotOrder.indexOf(b.start));
  const hourlyEnabled = hourlyInput.enabled === true || hourlyInput.enabled === "true";

  return {
    peak: {
      enabled: peakEnabled,
      weekdayMorning,
      weekdayEvening,
      weekend,
      eveningStart,
    },
    hourly: {
      enabled: hourlyEnabled,
      slots,
    },
  };
};

// Reads the wall-clock date and time the player picked. Formatting the ISO
// string keeps the pricing tied to the turf's intended local time even when
// the API server runs in another timezone.
export const parseStartDateTime = (startTime, selectedTurfDate) => {
  const iso = typeof startTime === "string" ? startTime.trim() : "";
  const isoMatch = iso.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/);
  if (isoMatch) {
    const startMinutes = Number(isoMatch[2]) * 60 + Number(isoMatch[3]);
    if (startMinutes < 0 || startMinutes >= 1440) {
      throw new Error("Invalid start time");
    }
    return {
      dateStr: validDateString(selectedTurfDate) ? selectedTurfDate : isoMatch[1],
      startMinutes,
    };
  }

  const clockMatch = iso.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (clockMatch) {
    const minutes = parseClockToMinutes(iso);
    if (minutes === null) throw new Error("Invalid start time");
    return {
      dateStr: validDateString(selectedTurfDate)
        ? selectedTurfDate
        : new Date().toISOString().slice(0, 10),
      startMinutes: minutes,
    };
  }

  throw new Error("Invalid start time");
};

export const quoteBooking = (turf, { dateStr, startMinutes, duration, addKit = false }) => {
  if (!validDateString(dateStr)) throw new Error("Invalid booking date");
  const hours = Number(duration);
  if (!Number.isInteger(hours) || hours < 1 || hours > 24) {
    throw new Error("Invalid booking duration");
  }
  if (!Number.isInteger(startMinutes) || startMinutes < 0 || startMinutes >= 1440) {
    throw new Error("Invalid start time");
  }

  const config = resolvePricingConfig(turf);
  const baseDate = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(baseDate.getTime())) throw new Error("Invalid booking date");

  const breakdown = [];
  let subtotal = 0;

  for (let index = 0; index < hours; index += 1) {
    const totalMinutes = startMinutes + index * 60;
    const dayOffset = Math.floor(totalMinutes / 1440);
    const slotMinutes = ((totalMinutes % 1440) + 1440) % 1440;
    const day = new Date(baseDate);
    day.setUTCDate(day.getUTCDate() + dayOffset);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const resolved = resolveSlotPrice(config, slotMinutes, weekend);
    subtotal += resolved.price;
    breakdown.push({
      start: minutesToKey(slotMinutes),
      startLabel: formatClockLabel(slotMinutes),
      endLabel: formatClockLabel(slotMinutes + 60),
      price: resolved.price,
      source: resolved.source,
      band: resolved.band,
    });
  }

  const convenienceFee = Math.round(subtotal * CONVENIENCE_FEE_RATE);
  const kitFee = addKit ? KIT_FEE : 0;
  const total = subtotal + convenienceFee + kitFee;

  return {
    currency: "INR",
    hours: breakdown,
    subtotal,
    convenienceFee,
    kitFee,
    total,
    basePrice: config.base,
  };
};

export const quoteFromRequest = (
  turf,
  { startTime, selectedTurfDate, duration, addKit = false }
) => {
  const { dateStr, startMinutes } = parseStartDateTime(startTime, selectedTurfDate);
  return quoteBooking(turf, { dateStr, startMinutes, duration, addKit });
};
