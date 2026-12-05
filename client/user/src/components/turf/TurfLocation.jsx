import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Clock, Crosshair, Navigation } from "lucide-react";

const pinIcon = L.divIcon({
  className: "tk-pin",
  html: '<div style="width:24px;height:24px;border-radius:50% 50% 50% 0;background:var(--logo-badge);border:2px solid var(--logo-mark);transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
});

function haversineKm(a, b) {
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

const formatKm = (km) =>
  km < 1
    ? `${Math.round(km * 1000)} m`
    : `${km.toFixed(km < 10 ? 1 : 0)} km`;

/**
 * "Find This Turf" section – embedded OpenStreetMap map, directions and a
 * "how far am I?" helper that uses the browser's geolocation.
 */
const TurfLocation = ({ turf }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const userMarkerRef = useRef(null);

  const rawLat = turf?.latitude;
  const rawLng = turf?.longitude;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  const hasCoords =
    rawLat !== null &&
    rawLng !== null &&
    rawLat !== undefined &&
    rawLng !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    !(lat === 0 && lng === 0);

  const [distance, setDistance] = useState(null);
  const [geoStatus, setGeoStatus] = useState("idle"); // idle | loading | done | denied | unsupported
  const [userPos, setUserPos] = useState(null);

  // Build the map once coordinates are known.
  useEffect(() => {
    const el = containerRef.current;
    if (!hasCoords || !el) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
      userMarkerRef.current = null;
    }

    const map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 16);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markerRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    mapRef.current = map;

    const t = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(t);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      userMarkerRef.current = null;
    };
  }, [hasCoords, lat, lng]);

  // Drop / move the "you are here" dot.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userPos) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userPos.lat, userPos.lng]);
    } else {
      // The "you are here" dot uses the theme's accent so it stays distinct
      // from the turf pin (which uses the theme's primary colour).
      const rootStyle = getComputedStyle(document.documentElement);
      const accent = rootStyle.getPropertyValue("--a").trim();
      const accentContent = rootStyle.getPropertyValue("--ac").trim();
      userMarkerRef.current = L.circleMarker([userPos.lat, userPos.lng], {
        radius: 8,
        color: accentContent ? `oklch(${accentContent})` : "#1d4ed8",
        fillColor: accent ? `oklch(${accent})` : "#3b82f6",
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map);
      try {
        map.fitBounds(
          L.latLngBounds([userPos.lat, userPos.lng], [lat, lng]).pad(0.3)
        );
      } catch {
        /* ignore */
      }
    }
  }, [userPos, lat, lng]);

  const locate = () => {
    if (!navigator.geolocation) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserPos(p);
        setGeoStatus("done");
        if (hasCoords) setDistance(haversineKm(p, { lat, lng }));
      },
      () => setGeoStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Prefer the text address for directions: Google resolves it precisely even
  // when our stored coordinates are only approximate.
  const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${turf.name}, ${turf.location}`
  )}`;

  return (
    <section
      id="find-turf"
      className="mt-10 rounded-3xl border border-tk-border bg-tk-surface-2 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Find This Turf</h2>
          <p className="mt-1 text-sm text-tk-muted">
            Location, directions and how far you are from the ground.
          </p>
        </div>
        <a
          href={directionsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-tk-accent px-4 py-2 text-sm font-bold text-tk-on-accent transition hover:brightness-95"
        >
          <Navigation size={16} /> Get Directions
        </a>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-tk-border">
          {hasCoords ? (
            <div
              ref={containerRef}
              className="relative z-0 h-[300px] w-full sm:h-[340px]"
            />
          ) : (
            <div className="flex h-[300px] w-full flex-col items-center justify-center gap-2 bg-tk-surface p-6 text-center text-sm text-tk-muted sm:h-[340px]">
              <MapPin className="text-tk-accent" size={28} />
              <p>
                Exact map pin not set for this turf yet. Use “Get Directions” to
                open it in Google Maps.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-tk-border bg-tk-surface p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tk-muted">
              <MapPin size={14} className="text-tk-accent" /> Address
            </p>
            <p className="mt-1 text-sm leading-relaxed">{turf.location}</p>
          </div>

          <div className="rounded-2xl border border-tk-border bg-tk-surface p-4">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tk-muted">
              <Clock size={14} className="text-tk-accent" /> Open Hours
            </p>
            <p className="mt-1 text-sm font-semibold">
              {turf.openTime || "—"} – {turf.closeTime || "—"}
            </p>
          </div>

          {hasCoords && (
            <div className="rounded-2xl border border-tk-border bg-tk-surface p-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-tk-muted">
                <Crosshair size={14} className="text-tk-accent" /> Distance from
                you
              </p>
              {distance !== null ? (
                <p className="mt-1 text-lg font-bold text-tk-accent">
                  You’re about {formatKm(distance)} away
                </p>
              ) : (
                <button
                  type="button"
                  onClick={locate}
                  disabled={geoStatus === "loading"}
                  className="mt-2 inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-3 py-2 text-sm font-semibold hover:border-tk-accent disabled:opacity-60"
                >
                  <Crosshair size={15} />
                  {geoStatus === "loading"
                    ? "Locating…"
                    : "Use my location"}
                </button>
              )}
              {geoStatus === "denied" && (
                <p className="mt-2 text-xs text-tk-muted">
                  Location permission was blocked, so distance can’t be shown.
                </p>
              )}
              {geoStatus === "unsupported" && (
                <p className="mt-2 text-xs text-tk-muted">
                  This browser doesn’t support location.
                </p>
              )}
              <p className="mt-2 text-xs text-tk-muted">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default TurfLocation;
