import MatchPost from "../../models/matchPost.model.js";
import RecurringBooking from "../../models/recurringBooking.model.js";
import Coupon from "../../models/coupon.model.js";
import Membership from "../../models/membership.model.js";
import Booking from "../../models/booking.model.js";
import { emitCommunityChanged } from "../../realtime/index.js";

export const listMatchPosts = async (_req, res) => {
  try {
    const posts = await MatchPost.find({ status: "open" })
      .sort({ createdAt: -1 })
      .populate("host", "name")
      .populate("turf", "name location");
    res.json(posts);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const createMatchPost = async (req, res) => {
  try {
    const { booking, sport, playersNeeded, details } = req.body;
    const b = await Booking.findOne({ _id: booking, user: req.user.user }).populate(
      "turf"
    );
    if (!b || !b.timeSlot)
      return res
        .status(400)
        .json({ message: "A valid booking is required to post a match." });
    const post = await MatchPost.create({
      booking,
      turf: b.turf._id,
      host: req.user.user,
      sport,
      playersNeeded: Number(playersNeeded),
      details,
    });
    emitCommunityChanged();
    res.status(201).json(post);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const joinMatchPost = async (req, res) => {
  try {
    const p = await MatchPost.findById(req.params.id);
    if (!p || p.status !== "open")
      return res.status(404).json({ message: "Post not found or closed" });
    if (String(p.host) === String(req.user.user))
      return res.status(400).json({ message: "Host cannot join own post" });
    if (p.joined.some((x) => String(x) === String(req.user.user)))
      return res.status(409).json({ message: "Already joined" });
    if (p.joined.length >= p.playersNeeded)
      return res.status(409).json({ message: "Players limit reached" });
    p.joined.push(req.user.user);
    if (p.joined.length >= p.playersNeeded) p.status = "closed";
    await p.save();
    emitCommunityChanged();
    res.json(p);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const requestRecurring = async (req, res) => {
  try {
    const { turf, weekday, startTime, durationHours, startDate, endDate, notes } =
      req.body;
    if (new Date(endDate) <= new Date(startDate))
      return res
        .status(400)
        .json({ message: "End date must follow start date" });
    const item = await RecurringBooking.create({
      user: req.user.user,
      turf,
      weekday,
      startTime,
      durationHours,
      startDate,
      endDate,
      notes,
    });
    res.status(201).json({
      message:
        "Recurring request submitted. Owner confirmation and payment are required for each occurrence.",
      item,
    });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const validateCoupon = async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase(),
      amount = Number(req.body.amount);
    const c = await Coupon.findOne({ code, active: true });
    if (
      !c ||
      (c.expiresAt && c.expiresAt < new Date()) ||
      (c.usageLimit != null && c.usedCount >= c.usageLimit) ||
      amount < c.minSpend
    )
      return res
        .status(400)
        .json({ message: "Coupon is invalid, expired, or not applicable" });
    const discount = c.discountType === "percent" ? (amount * c.value) / 100 : c.value;
    res.json({
      code,
      discount: Math.min(amount, discount),
      finalAmount: Math.max(0, amount - discount),
    });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
};

export const listMemberships = async (_req, res) => {
  try {
    res.json(await Membership.find({ active: true }).populate("turf", "name location"));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
