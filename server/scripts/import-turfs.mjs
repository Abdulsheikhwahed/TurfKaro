import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { parse, format, isValid, isBefore } from "date-fns";
import cloudinary from "../utils/cloudinary.js";
import Turf from "../models/turf.model.js";
import Owner from "../models/owner.model.js";

dotenv.config();

const ownerEmail = process.argv[2];
const dryRun = process.argv.includes("--dry");

// Turns "6:00", "06:00", "18:00", "6 PM", "6:00 pm" into "06:00 PM"
function normalizeTime(value) {
  const t = value.trim().toUpperCase().replace(/\s+/g, " ");
  const patterns = ["hh:mm a", "h:mm a", "h a", "HH:mm", "H:mm"];
  for (const p of patterns) {
    const d = parse(t, p, new Date());
    if (isValid(d)) return format(d, "hh:mm a");
  }
  return null;
}

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") {
      cur += c;
    }
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  return body.map((r) =>
    Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()]))
  );
}

const main = async () => {
  if (!ownerEmail) {
    console.log("Usage: node scripts/import-turfs.mjs owner@email.com [--dry]");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const owner = await Owner.findOne({ email: ownerEmail });
  if (!owner) {
    console.log(`No owner found with email ${ownerEmail}`);
    process.exit(1);
  }
  if (owner.role !== "owner") {
    console.log(`Note: this account's role is "${owner.role}", not "owner".`);
  }

  const text = fs.readFileSync("import/turfs.csv", "utf8").replace(/^\uFEFF/, "");
  const rows = parseCSV(text);
  const required = [
    "name", "description", "location", "sports",
    "pricePerHour", "openTime", "closeTime", "image",
  ];

  let added = 0;
  let skipped = 0;

  for (const [i, r] of rows.entries()) {
    const label = `Row ${i + 2} (${r.name || "no name"})`;

    const missing = required.filter((k) => !r[k]);
    if (missing.length) {
      console.log(`SKIP ${label}: missing ${missing.join(", ")}`);
      skipped++;
      continue;
    }

       const rawPrice = r.pricePerHour.replace(/,/g, "").replace(/[^0-9.-]/g, "");
    const price = /^[0-9]+(\.[0-9]+)?$/.test(rawPrice) ? Number(rawPrice) : NaN;
    if (!Number.isFinite(price) || price <= 0) {
      console.log(`SKIP ${label}: pricePerHour must be a number`);
      skipped++;
      continue;
    }

    const openTime = normalizeTime(r.openTime);
    const closeTime = normalizeTime(r.closeTime);
    if (!openTime || !closeTime) {
      console.log(`SKIP ${label}: can't read the times (${r.openTime} / ${r.closeTime})`);
      skipped++;
      continue;
    }
    const o = parse(openTime, "hh:mm a", new Date());
    const c = parse(closeTime, "hh:mm a", new Date());
    if (!isBefore(o, c)) {
      console.log(`SKIP ${label}: closing time must be after opening time and not past 11:59 PM`);
      skipped++;
      continue;
    }

    const file = path.join("import", "images", r.image);
    if (!fs.existsSync(file)) {
      console.log(`SKIP ${label}: photo not found (${file})`);
      skipped++;
      continue;
    }

    if (await Turf.findOne({ owner: owner._id, name: r.name })) {
      console.log(`SKIP ${label}: already exists`);
      skipped++;
      continue;
    }

    if (dryRun) {
      console.log(`OK   ${label}  ${openTime} - ${closeTime}  (dry run, nothing saved)`);
      continue;
    }

    try {
      const up = await cloudinary.uploader.upload(file, {
        folder: "TurfKaro/turfs",
      });
      await Turf.create({
        name: r.name,
        description: r.description,
        location: r.location,
        image: up.secure_url,
        sportTypes: r.sports.split(";").map((s) => s.trim()).filter(Boolean),
        pricePerHour: price,
        openTime,
        closeTime,
        owner: owner._id,
      });
      console.log(`ADDED ${label}  ${openTime} - ${closeTime}`);
      added++;
    } catch (err) {
      console.log(`FAIL ${label}: ${err.message}`);
      skipped++;
    }
  }

  console.log(`\nDone. Added: ${added}, skipped or failed: ${skipped}`);
  await mongoose.disconnect();
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
