import chalk from "chalk";
import Turf from "../../models/turf.model.js";
import TimeSlot from "../../models/timeSlot.model.js";
import Review from "../../models/review.model.js";
import { format, parseISO, startOfDay } from "date-fns";
import {
  buildDayPrices,
  buildPriceTable,
  getPriceRange,
  isWeekendDate,
} from "../../utils/pricing.js";

// get all turfs
export const getAllTurfs = async (req, res) => {
  try {
    const turfs = await Turf.find({}).lean();

    // average rating and number of reviews for every turf
    const stats = await Review.aggregate([
      {
        $group: {
          _id: "$turf",
          avgRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
    ]);
    const byTurf = new Map(stats.map((s) => [String(s._id), s]));

    const withRatings = turfs.map((turf) => {
      const s = byTurf.get(String(turf._id));
      return {
        ...turf,
        avgRating: s ? s.avgRating : 0,
        reviewCount: s ? s.reviewCount : 0,
        ...getPriceRange(turf),
        priceTable: buildPriceTable(turf),
      };
    });

    return res.status(200).json({ turfs: withRatings });
  } catch (err) {
    console.log(chalk.red("Error in getAllTurfs"), err);
    return res.status(500).json({ message: err.message });
  }
};

// get single turf by id

export const getTurfById = async (req, res) => {
  const { id } = req.params;
  try {
    const turf = await Turf.findById(id);
    if (!turf) {
      return res.status(404).json({ message: "Turf not found" });
    }
    return res.status(200).json({
      turf: {
        ...turf.toObject(),
        ...getPriceRange(turf),
        priceTable: buildPriceTable(turf),
      },
    });
  } catch (error) {
    console.log(chalk.red("Error in getTurfById"), error);
    return res.status(500).json({ message: error.message });
  }
};

// get turf owner contact (protected: logged-in players only)
export const getTurfOwnerContact = async (req, res) => {
  const { id } = req.params;
  try {
    const turf = await Turf.findById(id).populate(
      "owner",
      "name email phone avatar role"
    );
    if (!turf) {
      return res.status(404).json({ message: "Turf not found" });
    }
    if (!turf.owner) {
      return res.status(404).json({ message: "Owner details not available" });
    }
    const owner = turf.owner;
    return res.status(200).json({
      owner: {
        id: String(owner._id),
        name: owner.name || "Turf Owner",
        email: owner.email || "",
        phone: owner.phone || "",
        avatar: owner.avatar || "",
        role: owner.role || "owner",
      },
    });
  } catch (error) {
    console.log(chalk.red("Error in getTurfOwnerContact"), error);
    return res.status(500).json({ message: error.message });
  }
};

// get time slots by turf id

export const getTimeSlotByTurfId = async (req, res) => {
  const { date, turfId } = req.query;

  const selectedDate = new Date(date);
  const startOfSelectedDate = startOfDay(selectedDate);
  const endOfSelectedDate = new Date(startOfSelectedDate);
  endOfSelectedDate.setDate(endOfSelectedDate.getDate() + 1);

  const query = {
    turf: turfId,
    startTime: { $gte: startOfSelectedDate },
    endTime: { $lt: endOfSelectedDate },
  };

  try {
    const turf = await Turf.findById(turfId).select(
      "openTime closeTime pricePerHour pricing"
    );
    if (!turf) {
      return res.status(404).json({ message: "Turf not found" });
    }

    // get all time slot when there is no turfid  in Timeslot db
    const bookedTime = await TimeSlot.find(query).select("startTime endTime status blockReason");
    const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))
      ? String(date)
      : new Date().toISOString().slice(0, 10);
    const timeSlots = {
      openTime: turf.openTime,
      closeTime: turf.closeTime,
      pricePerHour: turf.pricePerHour,
      pricing: turf.pricing || null,
    };
    const priceTable = buildPriceTable(turf);
    const dayPrices = buildDayPrices(turf, dateStr);

    return res.status(200).json({
      timeSlots,
      bookedTime,
      priceTable,
      dayPrices,
      dayType: isWeekendDate(dateStr) ? "weekend" : "weekday",
    });
  } catch (error) {
    console.log(chalk.red("Error in getTimeSlotByTurfId"), error);
    return res.status(500).json({ message: error.message });
  }
};
