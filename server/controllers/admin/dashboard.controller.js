import User from "../../models/user.model.js";
import Turf from "../../models/turf.model.js";
import Booking from "../../models/booking.model.js";
import OwnerRequest from "../../models/ownerRequest.model.js";
import Owner from "../../models/owner.model.js";

const getDashboard = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const [
      totalUsers,
      totalOwners,
      totalTurfs,
      totalBookings,
      pendingRequests,
      rejectedRequests,
      newUsers,
      totalRevenue,
      bookingHistory,
      bookingsPerTurf,
      statusCounts,
      recentBookings,
      pendingOwnerList,
    ] = await Promise.all([
      User.countDocuments(),
      Owner.countDocuments({ role: "owner" }),
      Turf.countDocuments(),
      Booking.countDocuments(),
      OwnerRequest.countDocuments({ status: "pending" }),
      OwnerRequest.countDocuments({ status: "rejected" }),
      User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),

      Booking.aggregate([
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ]),

      Booking.aggregate([
        { $match: { createdAt: { $gte: sixtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            amount: { $sum: "$totalPrice" },
            bookings: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            date: "$_id",
            amount: 1,
            bookings: 1,
            _id: 0,
          },
        },
      ]),

      Booking.aggregate([
        {
          $group: {
            _id: "$turf",
            bookings: { $sum: 1 },
            revenue: { $sum: "$totalPrice" },
          },
        },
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
        { $sort: { revenue: -1, bookings: -1 } },
        { $limit: 6 },
      ]),

      Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),

      Booking.find()
        .populate("user", "name email")
        .populate("turf", "name")
        .select("totalPrice status paymentStatus paymentMethod createdAt")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),

      OwnerRequest.find({ status: "pending" })
        .select("name email phone createdAt")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const status = { confirmed: 0, cancelled: 0, refunded: 0 };
    for (const row of statusCounts) status[row._id] = row.count;

    return res.status(200).json({
      totalUsers,
      totalOwners,
      totalTurfs,
      totalBookings,
      pendingRequests,
      rejectedRequests,
      newUsers,
      totalRevenue: totalRevenue[0]?.total || 0,
      bookingHistory,
      bookingsPerTurf,
      status,
      recentBookings: recentBookings.map((b) => ({
        id: b._id,
        user: b.user?.name || "Unknown user",
        turf: b.turf?.name || "Unknown turf",
        totalPrice: b.totalPrice,
        status: b.status,
        paymentStatus: b.paymentStatus,
        paymentMethod: b.paymentMethod,
        createdAt: b.createdAt,
      })),
      pendingOwnerList,
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({ message: "Error getting dashboard" });
  }
};

export default getDashboard;
