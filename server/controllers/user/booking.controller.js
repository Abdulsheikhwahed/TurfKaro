import adjustTime from "../../utils/adjustTime.js";
import razorpay from "../../config/razorpay.js";
import crypto from "crypto";
import Booking from "../../models/booking.model.js";
import TimeSlot from "../../models/timeSlot.model.js";
import generateQRCode from "../../utils/generateQRCode.js";
import {
  buildPassPayload,
  ensurePassCode,
  generatePassCode,
} from "../../utils/passCode.js";
import Turf from "../../models/turf.model.js";
import generateEmail, {
  generateHTMLContent,
} from "../../utils/generateEmail.js";
import User from "../../models/user.model.js";
import Owner from "../../models/owner.model.js";
import { emitBookingChanged } from "../../realtime/index.js";
import { quoteFromRequest } from "../../utils/pricing.js";
import { format, parseISO } from "date-fns";

const priceChangedResponse = (res, message, quote) =>
  res.status(409).json({
    success: false,
    code: "PRICE_CHANGED",
    message,
    quote,
  });

export const createOrder = async (req, res) => {
  const userId = req.user.user;
  try {
    const { turfId, startTime, duration, addKit = false, totalPrice } =
      req.body || {};
    const hours = Number(duration);
    if (
      !turfId ||
      !startTime ||
      !Number.isInteger(hours) ||
      hours < 1 ||
      hours > 24
    ) {
      return res
        .status(400)
        .json({ message: "Missing or invalid booking details" });
    }

    // select only name and contact and email
    const [user, turf] = await Promise.all([
      User.findById(userId).select("name  email"),
      Turf.findById(turfId).select("pricePerHour openTime closeTime pricing"),
    ]);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }
    if (!turf) {
      return res.status(404).json({ message: "Turf not found" });
    }

    let quote;
    try {
      quote = quoteFromRequest(turf, {
        startTime,
        selectedTurfDate: req.body?.selectedTurfDate,
        duration: hours,
        addKit: Boolean(addKit),
      });
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    if (
      totalPrice !== undefined &&
      totalPrice !== null &&
      Math.round(Number(totalPrice)) !== quote.total
    ) {
      return priceChangedResponse(
        res,
        "Pricing for this slot has changed. Please refresh the rates and try again.",
        quote
      );
    }

    const options = {
      amount: quote.total * 100,
      currency: "INR",
      receipt: `receipt${Date.now()}`,
      notes: {
        turfId: String(turf._id),
        userId: String(userId),
      },
    };
    const order = await razorpay.orders.create(options);
    return res.status(200).json({ order, user, quote });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

export const verifyPayment = async (req, res) => {
  const userId = req.user.user;

  const {
    id: turfId,
    duration,
    startTime,
    endTime,
    selectedTurfDate,
    totalPrice,
    addKit = false,
    paymentId,
    orderId,
    razorpay_signature,
  } = req.body;

  try {
    const formattedStartTime = format(parseISO(startTime), "hh:mm a");
    const formattedEndTime = format(parseISO(endTime), "hh:mm a");
    const formattedDate = format(parseISO(selectedTurfDate), "d MMM yyyy");

    // verify the Razorpay signature
    const hmac = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET);
    hmac.update(`${orderId}|${paymentId}`);
    const generatedSignature = hmac.digest("hex");
    if (generatedSignature !== razorpay_signature) {
      console.log("Payment Verification Failed");
      return res
        .status(400)
        .json({ success: false, message: "Payment Verification Failed" });
    }

    // payment successful

    //  why format here?
    // This time is storing in DB for the time slot that is created
    const adjustedStartTime = adjustTime(startTime, selectedTurfDate);
    const adjustedEndTime = adjustTime(endTime, selectedTurfDate);

    const [user, turf] = await Promise.all([
      User.findById(userId),
      Turf.findById(turfId),
    ]);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    if (!turf) {
      return res
        .status(404)
        .json({ success: false, message: "Turf not found" });
    }

    // Recompute the authoritative slot price; never trust the client amount.
    let quote;
    try {
      quote = quoteFromRequest(turf, {
        startTime,
        selectedTurfDate,
        duration,
        addKit: Boolean(addKit),
      });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (
      totalPrice !== undefined &&
      totalPrice !== null &&
      Math.round(Number(totalPrice)) !== quote.total
    ) {
      return priceChangedResponse(
        res,
        "Payment amount does not match the current slot price. Please refresh and try again.",
        quote
      );
    }
    const amount = quote.total;

    // Server-side overlap protection: check the entire requested interval, not just its start.
    const conflict = await TimeSlot.findOne({ turf: turfId, startTime: { $lt: adjustedEndTime }, endTime: { $gt: adjustedStartTime } });
    if (conflict) {
      return res.status(409).json({ success: false, message: "This time has just become unavailable. Please choose another slot." });
    }

    // Allocate the match-pass code and generate the scannable gate QR for it.
    const passCode = generatePassCode();
    const QRcode = await generateQRCode(buildPassPayload(passCode));

    // Create time slot and booking

    const [timeSlot, booking] = await Promise.all([
      TimeSlot.create({
        turf: turfId,
        startTime: adjustedStartTime,
        endTime: adjustedEndTime,
        status: "booked",
      }),
      Booking.create({
        user: userId,
        turf: turfId,
        timeSlot: null, // Will be updated after TimeSlot is created
        totalPrice: amount,
        passCode,
        qrCode: QRcode,
        status: "confirmed",
        paymentMethod: "online",
        paymentStatus: "paid",
        payment: { orderId, paymentId },
      }),
    ]);

    // Update the booking with time slot

    booking.timeSlot = timeSlot._id;

    await Promise.all([
      booking.save(),
      User.findByIdAndUpdate(userId, { $push: { bookings: booking._id } }),
    ]);

    // Notify the owner/admin/player immediately, before the slower email step.
    emitBookingChanged({
      ownerId: turf.owner,
      userId,
      turfId: turf._id,
      bookingId: booking._id,
      action: "created",
    });

    // Generate and send email
    const htmlContent = generateHTMLContent(
      turf.name,
      turf.location,
      formattedDate,
      formattedStartTime,
      formattedEndTime,
      amount,
      QRcode
    );

    await generateEmail(user.email, "Booking Confirmation", htmlContent);
    const owner = await Owner.findById(turf.owner).select("email name");
    if (owner?.email) await generateEmail(owner.email, "New TurfKaro booking", `<p>A new booking has been confirmed for ${turf.name}.</p><p>${formattedDate}, ${formattedStartTime} - ${formattedEndTime}</p><p>Customer: ${user.name} (${user.email})</p>`);
    return res.status(200).json({
      success: true,
      message: "Booking successful, Check your email for the receipt",
      totalPrice: amount,
      quote,
    });
  } catch (error) {
    console.error("Error in verifyPayment", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while processing your booking",
    });
  }
};

// Create a confirmed booking that will be paid at the turf (no online payment).
export const bookOffline = async (req, res) => {
  const userId = req.user.user;
  const {
    id: turfId,
    duration,
    startTime,
    endTime,
    selectedTurfDate,
    totalPrice,
    addKit = false,
  } = req.body;

  try {
    const hours = Number(duration);
    const amount = Number(totalPrice);

    if (
      !turfId ||
      !startTime ||
      !endTime ||
      !selectedTurfDate ||
      !Number.isInteger(hours) ||
      hours < 1 ||
      hours > 24 ||
      !amount ||
      amount <= 0
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Missing or invalid booking details" });
    }

    const formattedStartTime = format(parseISO(startTime), "hh:mm a");
    const formattedEndTime = format(parseISO(endTime), "hh:mm a");
    const formattedDate = format(parseISO(selectedTurfDate), "d MMM yyyy");

    const adjustedStartTime = adjustTime(startTime, selectedTurfDate);
    const adjustedEndTime = adjustTime(endTime, selectedTurfDate);

    const [user, turf] = await Promise.all([
      User.findById(userId),
      Turf.findById(turfId),
    ]);
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }
    if (!turf) {
      return res.status(404).json({ success: false, message: "Turf not found" });
    }

    // The server quote is authoritative for both display and stored totals.
    let quote;
    try {
      quote = quoteFromRequest(turf, {
        startTime,
        selectedTurfDate,
        duration: hours,
        addKit: Boolean(addKit),
      });
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (Math.round(amount) !== quote.total) {
      return priceChangedResponse(
        res,
        "Pricing for this slot has changed. Please refresh the rates and try again.",
        quote
      );
    }
    const payable = quote.total;

    // Same overlap protection as the online flow.
    const conflict = await TimeSlot.findOne({
      turf: turfId,
      startTime: { $lt: adjustedEndTime },
      endTime: { $gt: adjustedStartTime },
    });
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time has just become unavailable. Please choose another slot.",
      });
    }

    const passCode = generatePassCode();
    const QRcode = await generateQRCode(buildPassPayload(passCode));

    const timeSlot = await TimeSlot.create({
      turf: turfId,
      startTime: adjustedStartTime,
      endTime: adjustedEndTime,
      status: "booked",
    });

    const booking = await Booking.create({
      user: userId,
      turf: turfId,
      timeSlot: timeSlot._id,
      totalPrice: payable,
      passCode,
      qrCode: QRcode,
      status: "confirmed",
      paymentMethod: "offline",
      paymentStatus: "pending",
    });

    timeSlot.booking = booking._id;
    await Promise.all([
      timeSlot.save(),
      User.findByIdAndUpdate(userId, { $push: { bookings: booking._id } }),
    ]);

    // Notify the owner/admin/player immediately, before the slower email step.
    emitBookingChanged({
      ownerId: turf.owner,
      userId,
      turfId: turf._id,
      bookingId: booking._id,
      action: "created",
    });

    // Send confirmation + owner notification (failures are swallowed internally).
    const htmlContent = generateHTMLContent(
      turf.name,
      turf.location,
      formattedDate,
      formattedStartTime,
      formattedEndTime,
      payable,
      QRcode
    );
    await generateEmail(
      user.email,
      "Booking Confirmed — Pay at Turf",
      `${htmlContent}<p><strong>Payment mode:</strong> Pay at the turf (offline). Please pay ₹${payable} at the venue.</p>`
    );
    const owner = await Owner.findById(turf.owner).select("email name");
    if (owner?.email) {
      await generateEmail(
        owner.email,
        "New TurfKaro offline booking",
        `<p>A new pay-at-turf booking was confirmed for ${turf.name}.</p><p>${formattedDate}, ${formattedStartTime} - ${formattedEndTime}</p><p>Customer: ${user.name} (${user.email})</p><p>Amount to collect at the venue: ₹${payable}</p>`
      );
    }

    return res.status(201).json({
      success: true,
      message: "Booking confirmed. Please pay at the turf when you play.",
      bookingId: booking._id,
      totalPrice: payable,
      quote,
    });
  } catch (error) {
    console.error("Error in bookOffline", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while creating the offline booking",
    });
  }
};

// get bookings for a user
export const getBookings = async (req, res) => {
  const userId = req.user.user;
  try {
    const bookings = await Booking.find({ user: userId })
      .sort({ createdAt: -1 })
      .select(
        "qrCode totalPrice status createdAt payment paymentMethod paymentStatus passCode checkedInAt"
      )
      .populate("timeSlot", "startTime endTime")
      .populate("turf", "name location image sportTypes");

    // Legacy bookings had no pass code; allocate one now so their QR is scannable.
    await Promise.all(bookings.map((booking) => ensurePassCode(booking)));

    return res.status(200).json(
      bookings.map((booking) => {
        const plain = booking.toObject();
        return {
          ...plain,
          passPayload: buildPassPayload(plain.passCode),
        };
      })
    );
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: error.message });
  }
};


export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.user }).populate("timeSlot").populate("turf").populate("user");
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    if (booking.status !== "confirmed") return res.status(400).json({ message: "This booking is already cancelled" });
    if (booking.checkedInAt) return res.status(400).json({ message: "This booking is already checked in and can no longer be cancelled." });
    const cutoffHours = Number(process.env.CANCELLATION_FREE_HOURS ?? 12);
    const start = booking.timeSlot?.startTime;
    if (!start || new Date(start).getTime() - Date.now() < cutoffHours * 3600000) return res.status(400).json({ message: `Cancellation is allowed only at least ${cutoffHours} hours before the booking.` });
    const isOffline = (booking.paymentMethod || "online") === "offline";

    booking.status = "cancelled";
    booking.cancelledAt = new Date();

    let refundId = null;
    if (!isOffline) {
      const refund = await razorpay.payments.refund(booking.payment.paymentId, { amount: Math.round(booking.totalPrice * 100), notes: { bookingId: String(booking._id) } });
      booking.refundId = refund.id;
      refundId = refund.id;
    }
    await booking.save();

    if (booking.timeSlot) await TimeSlot.deleteOne({ _id: booking.timeSlot._id });

    emitBookingChanged({
      ownerId: booking.turf?.owner,
      userId: req.user.user,
      turfId: booking.turf?._id,
      bookingId: booking._id,
      action: "cancelled",
    });

    const userEmail = booking.user?.email;
    const owner = booking.turf?.owner ? await Owner.findById(booking.turf.owner).select("email") : null;

    if (isOffline) {
      if (userEmail) await generateEmail(userEmail, "Booking cancellation", `<p>Your pay-at-turf booking at ${booking.turf?.name || "the turf"} was cancelled. No online refund is needed because payment was never collected online.</p>`);
      if (owner?.email) await generateEmail(owner.email, "Booking cancellation notification", `<p>A pay-at-turf booking for ${booking.turf?.name || "your turf"} was cancelled.</p>`);
      return res.status(200).json({ success: true, message: "Booking cancelled. No online refund is needed for a pay-at-turf booking.", refundId: null });
    }

    if (userEmail) await generateEmail(userEmail, "Booking cancellation", `<p>Your booking at ${booking.turf?.name || "the turf"} was cancelled. Refund initiated (${refundId}).</p>`);
    if (owner?.email) await generateEmail(owner.email, "Booking cancellation notification", `<p>A booking for ${booking.turf?.name || "your turf"} was cancelled and its refund initiated.</p>`);
    return res.status(200).json({ success: true, message: "Booking cancelled and refund initiated", refundId });
  } catch (e) { return res.status(500).json({ message: e.error?.description || e.message }); }
};
