import TimeSlot from "../../models/timeSlot.model.js";
import Booking from "../../models/booking.model.js";
import Turf from "../../models/turf.model.js";
import { emitBookingChanged, emitSlotChanged } from "../../realtime/index.js";
import { parsePassPayload } from "../../utils/passCode.js";

const formatIstTimestamp = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
};

const serializeOwnerBooking = (booking) => {
  const start = booking.timeSlot?.startTime || null;
  const end = booking.timeSlot?.endTime || null;
  const duration =
    start && end
      ? (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60)
      : null;

  return {
    id: booking._id,
    userId: booking.user?._id || booking.user || null,
    passCode: booking.passCode || null,
    turfName: booking.turf?.name || "Unknown turf",
    userName: booking.user?.name || "Unknown player",
    userEmail: booking.user?.email || null,
    userPhone: booking.user?.phone || null,
    userAvatar: booking.user?.avatar || null,
    totalPrice: booking.totalPrice,
    paymentMethod: booking.paymentMethod || "online",
    paymentStatus: booking.paymentStatus || "paid",
    status: booking.status,
    bookingDate: booking.createdAt,
    duration,
    startTime: start,
    endTime: end,
    checkedInAt: booking.checkedInAt || null,
  };
};

// Owner scans a player's match pass at the gate. A valid, unused pass marks
// the booking as paid (collecting pay-at-turf dues) and checked in.
export const scanBookingPass = async (req, res) => {
  try {
    const raw =
      req.body?.code ??
      req.body?.qrData ??
      req.body?.payload ??
      req.body?.passCode ??
      "";

    const passCode = parsePassPayload(raw);
    if (!passCode) {
      return res.status(400).json({
        success: false,
        message:
          "This QR code isn't a valid TurfKaro match pass. Ask the player to open My Bookings and show their latest pass.",
      });
    }

    const booking = await Booking.findOne({ passCode })
      .populate("user", "name email phone avatar")
      .populate("turf", "name location owner")
      .populate("timeSlot", "startTime endTime");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message:
          "No booking matches this pass. Ask the player to refresh their Match Pass and try again.",
      });
    }

    if (!booking.turf) {
      return res.status(404).json({
        success: false,
        message: "The turf for this booking no longer exists.",
      });
    }

    if (String(booking.turf.owner) !== String(req.owner.id)) {
      return res.status(403).json({
        success: false,
        message: `This pass is for ${booking.turf.name}, which isn't one of your turfs.`,
      });
    }

    if (booking.status !== "confirmed") {
      const label = booking.status === "refunded" ? "refunded" : "cancelled";
      return res.status(400).json({
        success: false,
        message: `This booking was ${label}, so the match pass is no longer valid.`,
      });
    }

    if (booking.checkedInAt) {
      return res.status(200).json({
        success: true,
        alreadyCheckedIn: true,
        message: `This pass was already verified at ${formatIstTimestamp(
          booking.checkedInAt
        )}. Payment is marked as paid.`,
        booking: { ...serializeOwnerBooking(booking), checkedInAt: booking.checkedInAt },
      });
    }

    const now = new Date();
    const wasPending = booking.paymentStatus !== "paid";
    booking.checkedInAt = now;
    booking.checkedInBy = req.owner.id;
    booking.paymentStatus = "paid";
    await booking.save();

    emitBookingChanged({
      ownerId: req.owner.id,
      userId: booking.user?._id || booking.user,
      turfId: booking.turf._id,
      bookingId: booking._id,
      action: "checked-in",
    });

    const amount = Number(booking.totalPrice || 0).toLocaleString("en-IN");
    const message =
      wasPending && (booking.paymentMethod || "online") === "offline"
        ? `Payment of ₹${amount} marked as collected and check-in verified.`
        : "Match pass verified — payment is paid and check-in is confirmed.";

    return res.status(200).json({
      success: true,
      alreadyCheckedIn: false,
      message,
      booking: { ...serializeOwnerBooking(booking), checkedInAt: now },
    });
  } catch (error) {
    console.error("Error in scanBookingPass:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify this match pass. Please try again.",
    });
  }
};

export const getOwnerBookings = async (req, res) => {
  try {
    const ownerId = req.owner.id;
    const ownedTurfs = await Turf.find({ owner: ownerId }).select("_id");

    if (ownedTurfs.length === 0) {
      return res.status(200).json([]);
    }

    const turfIds = ownedTurfs.map((turf) => turf._id);

    const bookings = await Booking.aggregate([
      { $match: { turf: { $in: turfIds } } },
      {
        $lookup: {
          from: "users",
          localField: "user",
          foreignField: "_id",
          as: "user",
        },
      },
      {
        $lookup: {
          from: "turves",
          localField: "turf",
          foreignField: "_id",
          as: "turf",
        },
      },
      {
        $lookup: {
          from: "timeslots",
          localField: "timeSlot",
          foreignField: "_id",
          as: "timeSlot",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$turf", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$timeSlot", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          id: "$_id",
          userId: "$user._id",
          passCode: 1,
          qrCode: 1,
          checkedInAt: 1,
          checkedInBy: 1,
          turfName: "$turf.name",
          userName: "$user.name",
          userEmail: "$user.email",
          userPhone: "$user.phone",
          userAvatar: "$user.avatar",
          totalPrice: 1,
          paymentMethod: 1,
          paymentStatus: 1,
          status: 1,
          bookingDate: "$createdAt",
          duration: {
            $cond: [
              { $and: ["$timeSlot.startTime", "$timeSlot.endTime"] },
              {
                $divide: [
                  { $subtract: ["$timeSlot.endTime", "$timeSlot.startTime"] },
                  1000 * 60 * 60,
                ],
              },
              null,
            ],
          },
          startTime: "$timeSlot.startTime",
          endTime: "$timeSlot.endTime",
        },
      },
      { $sort: { bookingDate: -1 } },
    ]);

    return res.status(200).json(bookings);
  } catch (error) {
    console.error("Error in getOwnerBookings:", error);
    res
      .status(500)
      .json({ message: "Error fetching bookings", error: error.message });
  }
};
export const blockTurfSlot = async (req,res) => {
 try {
  const { turfId, startTime, endTime, reason } = req.body;
  if (!turfId || !startTime || !endTime || new Date(endTime) <= new Date(startTime)) return res.status(400).json({message:"Valid turf and time range are required"});
  const turf = await Turf.findOne({_id:turfId,owner:req.owner.id});
  if(!turf) return res.status(404).json({message:"Turf not found"});
  const overlap = await TimeSlot.findOne({turf:turfId,startTime:{$lt:new Date(endTime)},endTime:{$gt:new Date(startTime)}});
  if(overlap) return res.status(409).json({message:"This time overlaps an existing booking or block"});
  const block = await TimeSlot.create({turf:turfId,startTime:new Date(startTime),endTime:new Date(endTime),status:"blocked",blockReason:reason||"Owner blocked slot"});
  emitSlotChanged({ ownerId: req.owner.id, turfId, action: "blocked" });
  return res.status(201).json({success:true,block});
 } catch(e){return res.status(500).json({message:e.message});}
};

export const getOwnerBlockedSlots = async (req, res) => {
  try {
    const ownedTurfs = await Turf.find({ owner: req.owner.id }).select("_id");
    const turfIds = ownedTurfs.map((t) => t._id);
    const blocks = await TimeSlot.find({ turf: { $in: turfIds }, status: "blocked", endTime: { $gte: new Date() } })
      .populate("turf", "name")
      .sort({ startTime: 1 })
      .lean();
    return res.status(200).json(
      blocks.map((b) => ({
        id: b._id,
        turfId: b.turf?._id,
        turfName: b.turf?.name || "Unknown turf",
        startTime: b.startTime,
        endTime: b.endTime,
        reason: b.blockReason || "Owner blocked slot",
      }))
    );
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

export const removeTurfBlock = async (req, res) => {
  try {
    const block = await TimeSlot.findOne({ _id: req.params.id, status: "blocked" }).populate("turf");
    if (!block || !block.turf || String(block.turf.owner) !== String(req.owner.id)) {
      return res.status(404).json({ message: "Block not found" });
    }
    const turfId = block.turf._id;
    await block.deleteOne();
    emitSlotChanged({ ownerId: req.owner.id, turfId, action: "unblocked" });
    return res.json({ success: true });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};
