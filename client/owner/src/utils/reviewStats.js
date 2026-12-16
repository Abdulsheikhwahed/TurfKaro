import {
  differenceInCalendarDays,
  format,
  isToday,
  isYesterday,
} from "date-fns";

export const CATEGORY_DEFS = [
  { key: "turfQuality", label: "Turf Quality" },
  { key: "floodlights", label: "Floodlights" },
  { key: "cleanliness", label: "Cleanliness" },
  { key: "staffCheckIn", label: "Staff & Check-in" },
];

const MS_DAY = 24 * 60 * 60 * 1000;

export const formatDuration = (ms) => {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return "";
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"}`;
  const hours = ms / (60 * 60 * 1000);
  if (hours < 24) return `${Number(hours.toFixed(1))} hrs`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
};

export const formatReviewTime = (value, now = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (isToday(date)) return `Today, ${format(date, "h:mm a")}`;
  if (isYesterday(date)) return `Yesterday, ${format(date, "h:mm a")}`;
  const days = differenceInCalendarDays(now, date);
  if (days > 0 && days <= 6) return `${days} day${days === 1 ? "" : "s"} ago`;
  return format(date, "d MMM yyyy");
};

// Short city label for the venue table, e.g. "... Kalaburagi, Karnataka 585103".
const STATE_WITH_PIN = /^(karnataka|maharashtra|telangana|andhra pradesh|tamil nadu|kerala|gujarat|rajasthan|madhya pradesh|uttar pradesh|delhi|haryana|punjab|goa|west bengal|odisha|bihar|jharkhand|assam)\b/i;

export const shortLocation = (location) => {
  const parts = String(location || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";
  const candidates = parts
    .slice(1)
    .filter((part) => !STATE_WITH_PIN.test(part) && !/\d{4,}/.test(part));
  const city =
    candidates.find((part) => /kalaburagi|gulbarga/i.test(part)) ||
    candidates[candidates.length - 2] ||
    candidates[candidates.length - 1] ||
    parts[parts.length - 1];
  return city;
};

export const ratingTone = (rating) => {
  const value = Number(rating) || 0;
  if (value >= 4) return "primary";
  if (value >= 3) return "warning";
  return "error";
};

export const replyRateTone = (rate) => {
  const value = Number(rate) || 0;
  if (value >= 90) return "success";
  if (value >= 60) return "warning";
  return "error";
};

export const computeReviewStats = (reviews = [], turfs = [], now = new Date()) => {
  const total = reviews.length;
  const overallRating = total
    ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / total
    : 0;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((review) => Number(review.rating) === stars).length;
    return {
      stars,
      count,
      pct: total ? Math.round((count / total) * 100) : 0,
    };
  });

  const fourStarPlusCount = reviews.filter((review) => Number(review.rating) >= 4).length;
  const fourStarPlusPct = total ? Math.round((fourStarPlusCount / total) * 100) : 0;

  const replied = reviews.filter((review) => Boolean(review.ownerReply));
  const pendingCount = total - replied.length;
  const flaggedCount = reviews.filter((review) => review.flagged).length;
  const responseRate = total ? (replied.length / total) * 100 : 0;
  const avgReplyMs = replied.length
    ? replied.reduce((sum, review) => sum + (Number(review.replyDelayMs) || 0), 0) /
      replied.length
    : null;

  const positive = reviews.filter((review) => Number(review.rating) >= 4);
  const positivePct = total ? Math.round((positive.length / total) * 100) : 0;

  const tagCounts = new Map();
  positive.forEach((review) => {
    (review.tags || []).forEach((tag) => {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    });
  });
  const topPraisedTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([tag]) => tag);

  const categoryAverages = CATEGORY_DEFS.map(({ key, label }) => {
    const values = reviews
      .map((review) => Number(review.categories?.[key]))
      .filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);
    const value = values.length
      ? values.reduce((sum, item) => sum + item, 0) / values.length
      : null;
    return {
      key,
      label,
      value: value == null ? null : Number(value.toFixed(1)),
      count: values.length,
    };
  });

  // Rolling 30-day average compared with the 30 days before that.
  const nowMs = now.getTime();
  const currentStart = nowMs - 30 * MS_DAY;
  const previousStart = nowMs - 60 * MS_DAY;
  const within = (review, start, end) => {
    const time = new Date(review.createdAt).getTime();
    return Number.isFinite(time) && time > start && time <= end;
  };
  const current = reviews.filter((review) => within(review, currentStart, nowMs));
  const previous = reviews.filter((review) =>
    within(review, previousStart, currentStart)
  );
  let deltaLabel = "All time";
  let deltaValue = null;
  if (total > 0) {
    if (current.length > 0 && previous.length > 0) {
      const currentAvg =
        current.reduce((sum, review) => sum + review.rating, 0) / current.length;
      const previousAvg =
        previous.reduce((sum, review) => sum + review.rating, 0) / previous.length;
      deltaValue = Number((currentAvg - previousAvg).toFixed(1));
      deltaLabel = `${deltaValue >= 0 ? "+" : ""}${deltaValue.toFixed(1)} vs last mo`;
    } else if (current.length > 0) {
      deltaLabel = "New this month";
    } else if (previous.length > 0) {
      deltaLabel = "Quiet this month";
    }
  }

  const turfMap = new Map(turfs.map((turf) => [String(turf.id), turf]));
  const byTurf = new Map();
  reviews.forEach((review) => {
    const id = String(review.turf?.id || "");
    if (!id) return;
    if (!byTurf.has(id)) byTurf.set(id, []);
    byTurf.get(id).push(review);
  });

  const turfRows = [...byTurf.entries()]
    .map(([id, list]) => {
      const turf = turfMap.get(id) || {};
      const fallback = list[0]?.turf || {};
      const count = list.length;
      const avgRating =
        list.reduce((sum, review) => sum + review.rating, 0) / count;
      const repliedCount = list.filter((review) => review.ownerReply).length;
      const tagCount = new Map();
      list.forEach((review) => {
        (review.tags || []).forEach((tag) => {
          tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
        });
      });
      const topTag =
        [...tagCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "General";
      return {
        id,
        name: turf.name || fallback.name || "Unknown turf",
        image: turf.image || fallback.image || "",
        location: turf.location || fallback.location || "",
        sports: turf.sports || fallback.sports || [],
        avgRating,
        reviewCount: count,
        replyRate: Math.round((repliedCount / count) * 100),
        topTag,
      };
    })
    .sort(
      (a, b) =>
        b.reviewCount - a.reviewCount || b.avgRating - a.avgRating
    );

  return {
    total,
    overallRating,
    distribution,
    fourStarPlusPct,
    repliedCount: replied.length,
    pendingCount,
    flaggedCount,
    responseRate,
    avgReplyMs,
    positiveCount: positive.length,
    positivePct,
    topPraisedTags,
    categoryAverages,
    deltaLabel,
    deltaValue,
    turfRows,
  };
};
