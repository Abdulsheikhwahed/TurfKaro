// Match passes and booking slots are stored by the server as the selected
// wall-clock time + 5h30m, clamped to the selected IST calendar date. Undo
// that shift; for evening slots the clamp wrapped past midnight, so add the
// missing day back to keep the slot on its intended date.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const toIntendedSlotDate = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const istMinutesOfDay =
    Math.floor((date.getTime() + IST_OFFSET_MS) / 60000) % 1440;
  const adjustment =
    istMinutesOfDay < 330 ? DAY_MS - IST_OFFSET_MS : -IST_OFFSET_MS;
  return new Date(date.getTime() + adjustment);
};
