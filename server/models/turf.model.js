import mongoose from "mongoose";

// Owner-controlled peak/off-peak bands + optional per-hour overrides.
const pricingSlotSchema = new mongoose.Schema(
  {
    start: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const pricingSchema = new mongoose.Schema(
  {
    peak: {
      enabled: { type: Boolean, default: false },
      weekdayMorning: { type: Number },
      weekdayEvening: { type: Number },
      weekend: { type: Number },
      eveningStart: { type: String },
    },
    hourly: {
      enabled: { type: Boolean, default: false },
      slots: { type: [pricingSlotSchema], default: [] },
    },
  },
  { _id: false }
);

const turfSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    // Coordinates for the "Find the Turf" map. Optional: older turfs get backfilled.
    latitude: { type: Number },
    longitude: { type: Number },
    image: { type: String, required: true },
    images: [{ type: String }],
    sportTypes: [{ type: String, required: true }],
    pricePerHour: { type: Number, required: true },
    pricing: { type: pricingSchema, default: undefined },
    openTime: { type: String, required: true },
    closeTime: { type: String, required: true },
    reviews: [{ type: mongoose.Schema.Types.ObjectId, ref: "Review" }],
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Owner",
      required: true,
    },
  },
  { timestamps: true }
);

const Turf = mongoose.model("Turf", turfSchema);

export default Turf;
