import { validationResult } from "express-validator";
import cloudinary from "../../utils/cloudinary.js";
import Turf from "../../models/turf.model.js";
import chalk from "chalk";
import Review from "../../models/review.model.js"
import Booking from "../../models/booking.model.js";

export const turfRegister = async (req, res) => {
  const files = [...(req.files?.images || []), ...(req.files?.image || []), ...(Array.isArray(req.files) ? req.files : []), ...(req.file ? [req.file] : [])];
  const image = files[0]?.path;
  const owner = req.owner.id;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array() });
  }
  try {
    // upload the turf image to cloudinary
    const uploaded = await Promise.all((files || []).map((file) => cloudinary.uploader.upload(file.path, { folder: "TurfKaro/turfs" })));
    const turfImage = uploaded[0] || (image ? await cloudinary.uploader.upload(image, { folder: "TurfKaro/turfs" }) : null);
    if (!turfImage) return res.status(400).json({success:false,message:"At least one turf photo is required"});
    const turf = new Turf({ image: turfImage.secure_url, images: uploaded.map((u) => u.secure_url), owner, ...req.body });
    await turf.save();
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
  const { sportTypes, sportsType, ...otherDetails } = req.body;
  if (req.body.sportsType) {
    sportTypes.push(sportsType);
  }


  const updatedTurfData = {
    ...otherDetails,
    sportTypes,
  };

  try {
    const updatedTurf = await Turf.findOne({ owner: owner, _id: id });
    if (!updatedTurf) {
      return res
        .status(404)
        .json({ success: false, message: "Turf not found" });
    }

    await Turf.findOneAndUpdate({ owner: owner, _id: id }, updatedTurfData, {
      new: true,
    });
    const allTurfs = await Turf.find({ owner: owner });
    return res
      .status(200)
      .json({ success: true, message: "Turf updated successfully", allTurfs });
  } catch (err) {
    console.log(err.message);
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

    // remove the photo from Cloudinary (a failure here shouldn't block the delete)
    const match = turf.image?.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
    if (match) {
      try {
        await cloudinary.uploader.destroy(match[1]);
      } catch (e) {
        console.error(chalk.yellow("Cloudinary delete failed:"), e.message);
      }
    }

    await Review.deleteMany({ turf: id });
    await turf.deleteOne();

    return res
      .status(200)
      .json({ success: true, message: "Turf deleted successfully", id });
  } catch (err) {
    console.error(chalk.red(err.message));
    return res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadTurfGallery = async (req,res) => {
 try { const turf=await Turf.findOne({_id:req.params.id,owner:req.owner.id}); if(!turf)return res.status(404).json({message:"Turf not found"}); const uploads=await Promise.all((req.files||[]).map(f=>cloudinary.uploader.upload(f.path,{folder:"TurfKaro/turfs"}))); const urls=uploads.map(u=>u.secure_url); turf.images=[...(turf.images||[]),...urls]; if(!turf.image&&urls.length)turf.image=urls[0]; await turf.save(); return res.status(200).json({success:true,images:turf.images}); }catch(e){return res.status(500).json({message:e.message});}
};
