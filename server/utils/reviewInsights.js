// Lightweight keyword analysis for review comments. Tags are derived on the
// server so every client (owner dashboard, exports) sees the same labels.
const TAG_RULES = [
  { tag: "Floodlights", pattern: /\b(floodlights?|lights?|lighting|bright(?:ness)?)\b/i },
  {
    tag: "Turf Surface",
    pattern: /\b(turf|grass|pitch|surface|bounce|grip|cushion(?:ing|ed)?|mat)\b/i,
  },
  {
    tag: "Cleanliness",
    pattern: /\b(clean\w*|spotless|hygien\w*|washrooms?|restrooms?|toilets?|tidy)\b/i,
  },
  {
    tag: "Staff & Check-in",
    pattern: /\b(staff|check[\s-]?in|qr|security|grounds?man|manager|counter)\b/i,
  },
  {
    tag: "Lockers",
    pattern: /\b(lockers?|changing room|dressing room|shoe rack)\b/i,
  },
  {
    tag: "Equipment",
    pattern: /\b(supplies|stumps?|nets?|goals?|rackets?|bats?|balls?|bibs?|gloves?)\b/i,
  },
  { tag: "Parking", pattern: /\b(parking|park(?:ed|ing)?)\b/i },
  {
    tag: "Location",
    pattern: /\b(location|view|scenic|easy to find|accessible|central)\b/i,
  },
  {
    tag: "Refreshments",
    pattern: /\b(water|drinks?|refreshments?|cafeteria|juice|electrolyte\w*)\b/i,
  },
  {
    tag: "Value",
    pattern: /\b(price|pricing|affordable|cheap|worth|value|cost|budget)\b/i,
  },
  {
    tag: "Booking",
    pattern: /\b(booking|booked|refund|cancel\w*|app)\b/i,
  },
  {
    tag: "Maintenance",
    pattern:
      /\b(broken|damaged|dirty|leak\w*|smell\w*|overcrowded|not working|faulty|maintenance|repair)\b/i,
  },
];

export const extractReviewTags = (comment) => {
  if (!comment) return [];
  const text = String(comment);
  return TAG_RULES.filter((rule) => rule.pattern.test(text))
    .map((rule) => rule.tag)
    .slice(0, 4);
};
