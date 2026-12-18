import { validationResult } from "express-validator";
import cloudinary from "../../utils/cloudinary.js";
import Turf from "../../models/turf.model.js";
import chalk from "chalk";
import fs from "fs/promises";
import Review from "../../models/review.model.js"
import Booking from "../../models/booking.model.js";
import { emitTurfChanged } from "../../realtime/index.js";
import {
  buildPriceTable,
  getPriceRange,
  normalizePricingInput,
} from "../../utils/pricing.js";

// Multer writes uploads to disk; Cloudinary only needs the file once.
const cleanupLocalFiles = async (files = []) => {
  await Promise.allSettled(
    files.map((file) => (file?.path ? fs.unlink(file.path) : Promise.resolve()))
  );
};

// The cover can live in `images` too, so treat both fields as one photo list.
const collectPhotos = (turf) => {
  const photos = [];
  for (const url of [turf.image, ...(turf.images || [])]) {
    if (url && !photos.includes(url)) photos.push(url);
  }
  return photos;
};

// Pull the Cloudinary public id out of a secure_url so we can delete the asset.
const publicIdFromUrl = (url) => {
  const match = String(url || "").match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  return match ? match[1] : null;
};

// Deleting from Cloudinary is best effort: a failure must not block the DB update.
const destroyPhoto = async (url) => {
  const publicId = publicIdFromUrl(url);
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error(chalk.yellow("Cloudinary delete failed:"), err.message);
  }
};

// Normalise sport types coming from either a JSON body (string/array) or a
// multipart form (array of strings). Never assumes an array already exists.
const normaliseSportTypes = (...values) => {
  const out = [];
  for (const value of values) {
    if (value === undefined || value === null || value === "") continue;
    const list = Array.isArray(value) ? value : [value];
    for (const item of list) {
      const name = String(item).trim();
      if (name && !out.includes(name)) out.push(name);
    }
  }
  return out;
};

// Only these fields may be written from a request body. Keeps `owner`,
// `_id`, timestamps and review refs safe from tampering.
const TURF_EDITABLE_FIELDS = [
  "name",
  "description",
  "location",
  "latitude",
  "longitude",
  "pricePerHour",
  "openTime",
  "closeTime",
  "image",
  "images",
];

export const turfRegister = async (req, res) => {
  const files = [...(req.files?.images || []), ...(req.files?.image || []), ...(Array.isArray(req.files) ? req.files : []), ...(req.file ? [req.file] : [])];
  const owner = req.owner.id;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array() });
  }
  try {
    // upload the turf image to cloudinary
    const uploaded = await Promise.all((files || []).map((file) => cloudinary.uploader.upload(file.path, { folder: "TurfKaro/turfs" })));
    await cleanupLocalFiles(files);
    const turfImage = uploaded[0];
    if (!turfImage) return res.status(400).json({success:false,message:"At least one turf photo is required"});

    const body = req.body || {};
    const turf = new Turf({
      name: body.name,
      description: body.description,
      location: body.location,
      latitude: body.latitude,
      longitude: body.longitude,
      pricePerHour: body.pricePerHour,
      openTime: body.openTime,
      closeTime: body.closeTime,
      sportTypes: normaliseSportTypes(body.sportTypes, body.sportsType),
      image: turfImage.secure_url,
      images: uploaded.map((u) => u.secure_url),
      owner,
    });
    await turf.save();
    emitTurfChanged({ ownerId: owner, turfId: turf._id, action: "created" });
    return res
      .status(201)
      .json({ success: true, message: "Turf created successfully" });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

// get all turfs by owner id

export const getTurfByOwner = async (req, res) => {
  const ownerId = req.owner.id;

  try {
    const turfs = await Turf.find({ owner: ownerId });

    // get all reviews by turf id of owner
    const turfsWithAvgRating = await Promise.all(
      turfs.map(async (turf) => {
        const reviewCount = turf.reviews.length;
        const avgRating =
          reviewCount > 0
            ? await Review.aggregate([
                { $match: { turf: turf._id } },
                { $group: { _id: null, avgRating: { $avg: "$rating" } } },
              ])
            : 0;
        return {
          ...turf.toObject(),
          avgRating: avgRating[0] ? avgRating[0].avgRating : 0,
          ...getPriceRange(turf),
        };
      })
    );

    return res.status(200).json(turfsWithAvgRating);
  } catch (err) {
    console.error("Error getting turfs by ownerId", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

//  edit turf by id

export const editTurfById = async (req, res) => {
  const owner = req.owner.id;

  const { id } = req.params;
  const body = req.body || {};
  const { sportTypes, sportsType } = body;

  // Build an explicit whitelist so `owner`, `_id`, `reviews` etc. can never
  // be overwritten through the edit form.
  const updatedTurfData = {};
  for (const key of TURF_EDITABLE_FIELDS) {
    if (body[key] !== undefined) updatedTurfData[key] = body[key];
  }

  // Accept both the modern `sportTypes` array and the legacy `sportsType`
  // string. Only replace the list when at least one value was sent.
  const nextSportTypes = normaliseSportTypes(sportTypes, sportsType);
  if (nextSportTypes.length > 0) updatedTurfData.sportTypes = nextSportTypes;

  try {
    const updatedTurf = await Turf.findOne({ owner: owner, _id: id });
    if (!updatedTurf) {
      return res
        .status(404)
        .json({ success: false, message: "Turf not found" });
    }

    await Turf.findOneAndUpdate({ owner: owner, _id: id }, updatedTurfData, {
      new: true,
      runValidators: true,
    });
    emitTurfChanged({ ownerId: owner, turfId: id, action: "updated" });
    const allTurfs = await Turf.find({ owner: owner });
    return res
      .status(200)
      .json({ success: true, message: "Turf updated successfully", allTurfs });
  } catch (err) {
    console.log(err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};
// Save peak/off-peak bands and the hour-by-hour price table for one turf.
export const updateTurfPricing = async (req, res) => {
  try {
    const owner = req.owner.id;
    const turf = await Turf.findOne({ _id: req.params.id, owner });
    if (!turf) {
      return res
        .status(404)
        .json({ success: false, message: "Turf not found" });
    }

    let normalized;
    try {
      normalized = normalizePricingInput(req.body?.pricing, turf);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    turf.pricing = normalized;
    await turf.save();
    emitTurfChanged({ ownerId: owner, turfId: turf._id, action: "pricing" });

    return res.status(200).json({
      success: true,
      message: "Pricing saved. Players now see the new rates.",
      pricing: turf.pricing,
      ...getPriceRange(turf),
      priceTable: buildPriceTable(turf),
    });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

// delete turf by id
export const deleteTurfById = async (req, res) => {
  const owner = req.owner.id;
  const { id } = req.params;

  try {
    const turf = await Turf.findOne({ _id: id, owner });
    if (!turf) {
      return res
        .status(404)
        .json({ success: false, message: "Turf not found" });
    }

    const bookingCount = await Booking.countDocuments({ turf: id });
    if (bookingCount > 0) {
      return res.status(409).json({
        success: false,
        message: `This turf has ${bookingCount} booking(s), so it can't be deleted.`,
      });
    }

    // remove every photo from Cloudinary (failures here shouldn't block the delete)
    await Promise.all(collectPhotos(turf).map(destroyPhoto));

    await Review.deleteMany({ turf: id });
    await turf.deleteOne();
    emitTurfChanged({ ownerId: owner, turfId: id, action: "deleted" });

    return res
      .status(200)
      .json({ success: true, message: "Turf deleted successfully", id });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadTurfGallery = async (req, res) => {
  try {
    const turf = await Turf.findOne({ _id: req.params.id, owner: req.owner.id });
    if (!turf) return res.status(404).json({ success: false, message: "Turf not found" });

    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ success: false, message: "Choose at least one photo to upload." });
    }

    const uploads = await Promise.all(
      files.map((file) => cloudinary.uploader.upload(file.path, { folder: "TurfKaro/turfs" }))
    );
    await cleanupLocalFiles(files);
    const urls = uploads.map((upload) => upload.secure_url);
    const photos = collectPhotos(turf);

    turf.images = [...photos, ...urls];
    if (!turf.image) turf.image = urls[0];
    await turf.save();
    emitTurfChanged({ ownerId: req.owner.id, turfId: turf._id, action: "photos" });

    return res.status(200).json({
      success: true,
      message: `${urls.length} photo${urls.length > 1 ? "s" : ""} added`,
      image: turf.image,
      images: turf.images,
    });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Pick a gallery photo to be the cover shown on cards.
export const setTurfCover = async (req, res) => {
  try {
    const { image } = req.body;
    const turf = await Turf.findOne({ _id: req.params.id, owner: req.owner.id });
    if (!turf) return res.status(404).json({ success: false, message: "Turf not found" });

    const photos = collectPhotos(turf);
    if (!image || !photos.includes(image)) {
      return res.status(400).json({ success: false, message: "That photo is not in this turf's gallery." });
    }

    turf.image = image;
    // Keep the cover first so the user-site gallery opens on it.
    turf.images = [image, ...photos.filter((url) => url !== image)];
    await turf.save();
    emitTurfChanged({ ownerId: req.owner.id, turfId: turf._id, action: "photos" });

    return res.status(200).json({
      success: true,
      message: "Cover photo updated",
      image: turf.image,
      images: turf.images,
    });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Remove one photo (and its Cloudinary asset). Promotes a new cover if needed.
export const deleteTurfPhoto = async (req, res) => {
  try {
    const { image } = req.body;
    const turf = await Turf.findOne({ _id: req.params.id, owner: req.owner.id });
    if (!turf) return res.status(404).json({ success: false, message: "Turf not found" });

    const photos = collectPhotos(turf);
    if (!image || !photos.includes(image)) {
      return res.status(400).json({ success: false, message: "That photo is not in this turf's gallery." });
    }
    if (photos.length <= 1) {
      return res.status(400).json({
        success: false,
        message: "A turf needs at least one photo. Upload a new one before deleting this.",
      });
    }

    const remaining = photos.filter((url) => url !== image);
    turf.images = remaining;
    if (turf.image === image) turf.image = remaining[0];
    await turf.save();
    await destroyPhoto(image);
    emitTurfChanged({ ownerId: req.owner.id, turfId: turf._id, action: "photos" });

    return res.status(200).json({
      success: true,
      message: "Photo deleted",
      image: turf.image,
      images: turf.images,
      removed: image,
    });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};
