import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Kalaburagi city centre – used until the owner drops a pin.
const DEFAULT_CENTER = [17.3297, 76.8343];

const pinIcon = L.divIcon({
  className: "tk-pin",
  html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:var(--logo-badge);border:2px solid var(--logo-mark);transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
});

/**
 * Click-and-drag map pin picker for the owner add/edit turf forms.
 * Reports { lat, lng } through onChange whenever the pin moves.
 */
const LocationPicker = ({ lat, lng, onChange }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const hasValue =
    lat !== null &&
    lng !== null &&
    lat !== undefined &&
    lng !== undefined &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng));

  const placeMarker = (map, la, ln) => {
    if (markerRef.current) {
      markerRef.current.setLatLng([la, ln]);
    } else {
      markerRef.current = L.marker([la, ln], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);
      markerRef.current.on("dragend", () => {
        const p = markerRef.current.getLatLng();
        onChangeRef.current?.({ lat: p.lat, lng: p.lng });
      });
    }
  };

  // Initialise the map once (StrictMode-safe: cleanup fully removes it).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
    }

    const start = hasValue ? [Number(lat), Number(lng)] : DEFAULT_CENTER;
    const map = L.map(el, { scrollWheelZoom: true }).setView(
      start,
      hasValue ? 16 : 13
    );

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    if (hasValue) placeMarker(map, Number(lat), Number(lng));

    map.on("click", (e) => {
      const { lat: la, lng: ln } = e.latlng;
      placeMarker(map, la, ln);
      onChangeRef.current?.({ lat: la, lng: ln });
    });

    mapRef.current = map;
    const t = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(t);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the marker in sync if the values change from outside.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasValue) return;
    placeMarker(map, Number(lat), Number(lng));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  return (
    <div className="form-control">
      <label className="label">
        <span className="label-text">Location pin</span>
      </label>
      <div
        ref={containerRef}
        className="relative z-0 h-56 w-full overflow-hidden rounded-box border border-base-300"
      />
      <p className="mt-1 text-xs opacity-70">
        Tap the map to drop the pin (or drag it). This is where “Find This Turf”
        points customers.
      </p>
      <p className="text-xs opacity-70">
        {hasValue
          ? `Pinned at ${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`
          : "No pin set yet — tap the map."}
      </p>
    </div>
  );
};

export default LocationPicker;
