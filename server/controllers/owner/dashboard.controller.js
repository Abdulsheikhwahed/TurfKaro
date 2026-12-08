import Booking from "../../models/booking.model.js";
import Review from "../../models/review.model.js";
import Turf from "../../models/turf.model.js";
import TimeSlot from "../../models/timeSlot.model.js";

export const getDashboardData = async (req, res) => {
  try {
    const ownerId = req.owner.id;

    const turfs = await Turf.find({ owner: ownerId }).select("_id name");
    const turfIds = turfs.map((turf) => turf._id);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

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
      todayBookings,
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
            from: "turfs",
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
      Booking.countDocuments({
        turf: { $in: turfIds },
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      }),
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
      todayBookings,
      recentBookings: recentBookings.map((b) => ({
        id: b._id,
        user: b.user?.name || "Unknown",
        turf: b.turf?.name || "Unknown",
        totalPrice: b.totalPrice,
        status: b.status,
        paymentStatus: b.paymentStatus,
        paymentMethod: b.paymentMethod,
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