import fs from "fs";
import mongoose from "mongoose";
import Turf from "../models/turf.model.js";

// Load server/.env manually (no dotenv dependency needed)
const env = fs.readFileSync(new URL("../.env", import.meta.url), "utf8");
for (const line of env.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
}

const CITY = { lat: 17.3297, lon: 76.8343 };
const MAX_KM = 30;
const requestGap = 1600;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const force = process.argv.includes("--force");

const BROAD = new Set([
  "city",
  "district",
  "state",
  "region",
  "county",
  "country",
  "postcode",
]);
const NOISE = /^(near|beside|besides|opposite|in front|behind|next to|adjacent|b\/?s)\b/i;

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function segments(location) {
  return location
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => !/^\d{6}$/.test(s))
    .filter((s) => !/^[0-9A-Z]{4}\+[0-9A-Z]{2,3}$/i.test(s))
    .filter((s) => !/karnataka/i.test(s))
    .filter((s) => !/india/i.test(s));
}

function buildQueries(location) {
  // Drop the turf name, then noise-phrase segments ("beside X", "near Y").
  const locs = segments(location).slice(1).filter((s) => !NOISE.test(s));
  const out = [];
  const push = (q) => {
    q = q.replace(/\s+/g, " ").trim();
    const full = `${q}, Kalaburagi, Karnataka`;
    if (q && !out.includes(full)) out.push(full);
  };
  if (locs.length) {
    // Most specific locality is usually the last segment before the city.
    push(locs[locs.length - 1]);
    push(locs.join(", "));
  }
  return out;
}

async function fetchJson(url, ms = 15000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "TurfKaro/1.0 (turf booking app; contact: support@turfkaro.in)",
        Accept: "application/json",
      },
      signal: ctrl.signal,
    });
    if (res.status === 429 || res.status === 503) return { rate: true };
    if (!res.ok) return { error: `HTTP ${res.status}` };
    return { json: await res.json() };
  } catch (e) {
    return { error: e.name === "AbortError" ? "timeout" : String(e.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function photon(q) {
  const u = new URL("https://photon.komoot.io/api/");
  u.searchParams.set("q", q);
  u.searchParams.set("limit", "6");
  u.searchParams.set("lang", "en");
  u.searchParams.set("lat", String(CITY.lat));
  u.searchParams.set("lon", String(CITY.lon));

  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetchJson(u.toString());
    if (r.rate) {
      console.log(`   … rate limited, backing off (attempt ${attempt + 1})`);
      await sleep(4000 * (attempt + 1));
      continue;
    }
    if (r.error) {
      console.log(`   … ${r.error}, retrying (attempt ${attempt + 1})`);
      await sleep(2500 * (attempt + 1));
      continue;
    }
    return (r.json.features || []).map((f) => ({
      lat: f.geometry.coordinates[1],
      lon: f.geometry.coordinates[0],
      type: f.properties.type || "other",
      label: [f.properties.name, f.properties.city, f.properties.state]
        .filter(Boolean)
        .join(", "),
    }));
  }
  return [];
}

await mongoose.connect(process.env.MONGO_URI);

const turfs = await Turf.find({}).select("name location latitude longitude");
console.log(`Geocoding ${turfs.length} turfs (polite mode)…\n`);

let specific = 0;
let kept = 0;
let cityOnly = 0;

for (const turf of turfs) {
  const candidates = buildQueries(turf.location);
  let chosen = null;

  for (const q of candidates) {
    const hits = await photon(q);
    await sleep(requestGap);
    const near = hits
      .map((h) => ({ ...h, km: haversineKm(CITY, h) }))
      .filter((h) => h.km <= MAX_KM && !BROAD.has(h.type));
    if (near.length) {
      chosen = { ...near[0], query: q };
      break;
    }
  }

  if (chosen) {
    await Turf.updateOne(
      { _id: turf._id },
      { latitude: chosen.lat, longitude: chosen.lon }
    );
    specific++;
    console.log(
      `OK     ${turf.name} -> ${chosen.lat.toFixed(5)}, ${chosen.lon.toFixed(
        5
      )} [${chosen.km.toFixed(1)}km ${chosen.type}] via "${chosen.query}"`
    );
  } else if (turf.latitude == null || turf.longitude == null) {
    await Turf.updateOne(
      { _id: turf._id },
      { latitude: CITY.lat, longitude: CITY.lon }
    );
    cityOnly++;
    console.log(`CITY   ${turf.name} (no pin available)`);
  } else {
    kept++;
    const isCity =
      Math.abs(turf.latitude - CITY.lat) < 1e-4 &&
      Math.abs(turf.longitude - CITY.lon) < 1e-4;
    console.log(
      `KEEP   ${turf.name} -> ${turf.latitude.toFixed(5)}, ${turf.longitude.toFixed(
        5
      )}${isCity ? " (city centre)" : ""}`
    );
  }
}

console.log(
  `\nDone. specific=${specific} keptExisting=${kept} cityFallback=${cityOnly}`
);
await mongoose.disconnect();
