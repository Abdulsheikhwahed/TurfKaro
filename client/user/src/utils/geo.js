// Shared geo helpers for distance-based turf features.

// Returns { lat, lng } for a turf, or null when it has no usable coordinates.
export function getTurfCoords(turf) {
  if (!turf) return null;
  const rawLat = turf.latitude;
  const rawLng = turf.longitude;
  if (
    rawLat === null ||
    rawLng === null ||
    rawLat === undefined ||
    rawLng === undefined
  ) {
    return null;
  }
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return null;
  }
  return { lat, lng };
}

// Great-circle distance between two { lat, lng } points, in kilometres.
export function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export const formatDistance = (km) =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;
