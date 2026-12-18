// Display helpers for the player-facing rate card, slot picker and quote.

export const DEFAULT_EVENING_START_MINUTES = 17 * 60;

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

export const getBandInfo = (source, band) => {
  if (source === "hourly") {
    return { label: "Custom rate", tone: "custom" };
  }
  if (source === "peak") {
    if (band === "weekend") return { label: "Weekend", tone: "weekend" };
    if (band === "weekday-evening") return { label: "Peak", tone: "peak" };
    return { label: "Off-Peak", tone: "offpeak" };
  }
  return { label: "Standard", tone: "standard" };
};

export const getEffectiveEveningMinutes = (turf) => {
  const open = parseClockToMinutes(turf?.openTime);
  const close = parseClockToMinutes(turf?.closeTime);
  let evening = parseClockToMinutes(turf?.pricing?.peak?.eveningStart);
  if (evening === null) evening = DEFAULT_EVENING_START_MINUTES;
  if (open !== null && evening < open) evening = open;
  if (close !== null && evening > close) evening = close;
  return evening;
};

export const getBandRate = (turf, band) => {
  const base = Number(turf?.pricePerHour) || 0;
  const peak = turf?.pricing?.peak;
  if (!peak?.enabled) return base;
  const key =
    band === "weekend"
      ? "weekend"
      : band === "weekday-evening"
      ? "weekdayEvening"
      : "weekdayMorning";
  const value = Number(peak[key]);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : base;
};

export const getBandWindow = (turf, band) => {
  const open = parseClockToMinutes(turf?.openTime);
  const close = parseClockToMinutes(turf?.closeTime);
  const openLabel = open === null ? turf?.openTime || "" : formatClockLabel(open);
  const closeLabel = close === null ? turf?.closeTime || "" : formatClockLabel(close);
  const evening = getEffectiveEveningMinutes(turf);
  const eveningLabel = formatClockLabel(evening);

  if (band === "weekend") return `${openLabel} – ${closeLabel}`;
  if (band === "weekday-morning") {
    if (open !== null && evening <= open) return "No morning hours";
    return `${openLabel} – ${eveningLabel}`;
  }
  if (open !== null && evening <= open) {
    return `All day · ${openLabel} – ${closeLabel}`;
  }
  return `${eveningLabel} – ${closeLabel}`;
};

export const getSelectedBand = (turf, selectedDate, selectedStartTime) => {
  if (!selectedDate) return null;
  const date =
    selectedDate instanceof Date ? selectedDate : new Date(selectedDate);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.getDay();
  if (day === 0 || day === 6) return "weekend";
  const startMinutes = parseClockToMinutes(selectedStartTime);
  if (startMinutes === null) return null;
  const evening = getEffectiveEveningMinutes(turf);
  return startMinutes >= evening ? "weekday-evening" : "weekday-morning";
};

// Mirrors the server quote using the day-specific slot prices returned by the
// timeslot endpoint, so totals on screen always match what will be charged.
export const quoteFromDayPrices = ({
  dayPrices,
  startTime,
  duration,
  basePrice,
  addKit = false,
}) => {
  const hours = Math.max(1, Math.round(Number(duration) || 1));
  const startMinutes = parseClockToMinutes(startTime);
  const byKey = new Map();
  const byLabel = new Map();
  for (const row of dayPrices || []) {
    if (row?.start) byKey.set(row.start, row);
    if (row?.label) byLabel.set(String(row.label).trim().toUpperCase(), row);
  }
  const fallbackPrice = Math.max(0, Math.round(Number(basePrice) || 0));
  const breakdown = [];
  let subtotal = 0;

  for (let index = 0; index < hours; index += 1) {
    const slotMinutes =
      startMinutes === null ? null : (startMinutes + index * 60) % 1440;
    const key = slotMinutes === null ? null : minutesToKey(slotMinutes);
    const label = slotMinutes === null ? "" : formatClockLabel(slotMinutes);
    const row =
      (key && byKey.get(key)) ||
      (label && byLabel.get(label.toUpperCase())) ||
      null;
    const rowPrice = Number(row?.price);
    const price =
      row && Number.isFinite(rowPrice) && rowPrice >= 0
        ? Math.round(rowPrice)
        : fallbackPrice;
    subtotal += price;
    breakdown.push({
      start: key,
      startLabel: row?.label || label || startTime || "",
      endLabel: row?.endLabel || (slotMinutes === null ? "" : formatClockLabel(slotMinutes + 60)),
      price,
      source: row?.source || "base",
      band: row?.band || null,
    });
  }

  const convenienceFee = Math.round(subtotal * 0.04);
  const kitFee = addKit ? 100 : 0;
  const total = subtotal + convenienceFee + kitFee;
  const baseSubtotal = fallbackPrice * hours;

  return {
    hours: breakdown,
    subtotal,
    convenienceFee,
    kitFee,
    total,
    baseSubtotal,
    deltaVsBase: subtotal - baseSubtotal,
  };
};
