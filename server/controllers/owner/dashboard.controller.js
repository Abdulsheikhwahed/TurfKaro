import Booking from "../../models/booking.model.js";
import Review from "../../models/review.model.js";
import Turf from "../../models/turf.model.js";
import TimeSlot from "../../models/timeSlot.model.js";

// India is UTC+05:30 with no DST. Returning the exact UTC instants that
// bracket "today" in Asia/Kolkata keeps the day boundary correct even if the
// server itself runs in UTC.
const IST_OFFSET_MS = 330 * 60 * 1000;
const istTodayWindow = (now = new Date()) => {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const startUtc = Date.UTC(
    ist.getUTCFullYear(),
    ist.getUTCMonth(),
    ist.getUTCDate()
  );
  const start = new Date(startUtc - IST_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
};

export const getDashboardData = async (req, res) => {
  try {
    const ownerId = req.owner.id;

    const turfs = await Turf.find({ owner: ownerId }).select("_id name");
    const turfIds = turfs.map((turf) => turf._id);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    // "Today" for the schedule strip, anchored to India time.
    const { start: istStart, end: istEnd } = istTodayWindow();

    const [
      totalBookings,
      totalReviews,
      totalRevenue,
      bookingsPerTurf,
      revenueOverTime,
      statusCounts,
      pendingPayments,
      recentBookings,
      upcomingToday,
      blockedSlots,
      todaySchedule,
    ] = await Promise.all([
      Booking.countDocuments({ turf: { $in: turfIds } }),
      Review.countDocuments({ turf: { $in: turfIds } }),
      Booking.aggregate([
        { $match: { turf: { $in: turfIds } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ]),
      Booking.aggregate([
        { $match: { turf: { $in: turfIds } } },
        { $group: { _id: "$turf", bookings: { $sum: 1 }, revenue: { $sum: "$totalPrice" } } },
        {
          $lookup: {
            from: "turves",
            localField: "_id",
            foreignField: "_id",
            as: "turfInfo",
          },
        },
        { $unwind: "$turfInfo" },
        {
          $project: {
            name: "$turfInfo.name",
            bookings: 1,
            revenue: 1,
          },
        },
        { $sort: { bookings: -1 } },
      ]),
      Booking.aggregate([
        { $match: { turf: { $in: turfIds } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$totalPrice" },
            bookings: { $sum: 1 },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 60 },
        { $sort: { _id: 1 } },
      ]),
      Booking.aggregate([
        { $match: { turf: { $in: turfIds } } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Booking.aggregate([
        { $match: { turf: { $in: turfIds }, paymentStatus: "pending", status: { $ne: "cancelled" } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" }, count: { $sum: 1 } } },
      ]),
      Booking.find({ turf: { $in: turfIds } })
        .populate("user", "name email")
        .populate("turf", "name")
        .populate("timeSlot", "startTime endTime")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      TimeSlot.countDocuments({
        turf: { $in: turfIds },
        status: "booked",
        startTime: { $gte: new Date(), $lt: endOfDay },
      }),
      TimeSlot.countDocuments({
        turf: { $in: turfIds },
        status: "blocked",
        endTime: { $gte: new Date() },
      }),
      // Bookings scheduled to be played today (by slot start time), earliest
      // first. Cancelled bookings are excluded from the strip.
      Booking.aggregate([
        {
          $match: {
            turf: { $in: turfIds },
            status: { $ne: "cancelled" },
          },
        },
        {
          $lookup: {
            from: "timeslots",
            localField: "timeSlot",
            foreignField: "_id",
            as: "slot",
          },
        },
        { $unwind: { path: "$slot", preserveNullAndEmptyArrays: true } },
        { $match: { "slot.startTime": { $gte: istStart, $lt: istEnd } } },
        {
          $lookup: {
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "userInfo",
          },
        },
        { $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: "turves",
            localField: "turf",
            foreignField: "_id",
            as: "turfInfo",
          },
        },
        { $unwind: { path: "$turfInfo", preserveNullAndEmptyArrays: true } },
        { $sort: { "slot.startTime": 1 } },
        {
          $project: {
            _id: 0,
            id: "$_id",
            userName: "$userInfo.name",
            userEmail: "$userInfo.email",
            userPhone: "$userInfo.phone",
            userAvatar: "$userInfo.avatar",
            turfName: "$turfInfo.name",
            startTime: "$slot.startTime",
            endTime: "$slot.endTime",
            totalPrice: 1,
            paymentStatus: 1,
            paymentMethod: 1,
            status: 1,
            passCode: 1,
            checkedInAt: 1,
          },
        },
      ]),
    ]);

    const distinctCustomers = turfIds.length
      ? (await Booking.distinct("user", { turf: { $in: turfIds } })).length
      : 0;

    const status = { confirmed: 0, cancelled: 0, refunded: 0 };
    for (const row of statusCounts) status[row._id] = row.count;

    res.json({
      totalBookings,
      totalReviews,
      totalRevenue: totalRevenue[0]?.total || 0,
      totalTurfs: turfs.length,
      totalCustomers: distinctCustomers,
      bookingsPerTurf,
      revenueOverTime,
      status,
      pendingPayments: {
        amount: pendingPayments[0]?.total || 0,
        count: pendingPayments[0]?.count || 0,
      },
      upcomingToday,
      blockedSlots,
      todayBookings: todaySchedule.length,
      todaySchedule,
      recentBookings: recentBookings.map((b) => ({
        id: b._id,
        user: b.user?.name || "Unknown",
        turf: b.turf?.name || "Unknown",
        totalPrice: b.totalPrice,
        status: b.status,
        paymentStatus: b.paymentStatus,
        paymentMethod: b.paymentMethod,
        passCode: b.passCode || null,
        checkedInAt: b.checkedInAt || null,
        startTime: b.timeSlot?.startTime || null,
        endTime: b.timeSlot?.endTime || null,
        createdAt: b.createdAt,
      })),
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    res
      .status(500)
      .json({ message: "Error fetching dashboard data", error: error.message });
  }
};