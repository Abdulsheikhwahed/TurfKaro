import TimeSlot from "../../models/timeSlot.model.js";
import Booking from "../../models/booking.model.js";
import Turf from "../../models/turf.model.js";
import { emitSlotChanged } from "../../realtime/index.js";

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
