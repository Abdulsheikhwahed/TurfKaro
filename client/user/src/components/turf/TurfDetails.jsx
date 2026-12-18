import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import useTurfData from "../../hooks/useTurfData";
import useReviews from "../../hooks/useReviews";
import useReservation from "../../hooks/useReservation";
import useTurfOwner from "../../hooks/useTurfOwner";
import IdentityHoverCard from "../common/IdentityHoverCard";
import Reviews from "../reviews/Reviews";
import TurfDetailsSkeleton from "../ui/TurfDetailsSkeleton";
import DateSelection from "../Reservation/DateSelection";
import TimeSelection from "../Reservation/TimeSelection";
import DurationSelection from "../Reservation/DurationSelection";
import ReservationSummary from "../Reservation/ReservationSummary";
import TurfLocation from "./TurfLocation";
import PricingRateCard from "./PricingRateCard";
import { formatInr } from "../../utils/pricing";
import {
  MapPin,
  Clock,
  Activity,
  ArrowLeft,
  Share2,
  Sun,
  Droplets,
  Armchair,
  BriefcaseMedical,
  Users,
  Wrench,
  Zap,
  ParkingCircle,
  CreditCard,
  Banknote,
  UserRound,
  Flame,
} from "lucide-react";

const amenities = [
  { icon: Sun, label: "LED Floodlights" },
  { icon: Droplets, label: "Water" },
  { icon: Armchair, label: "Seating" },
  { icon: BriefcaseMedical, label: "First Aid" },
  { icon: Users, label: "Washrooms" },
  { icon: Wrench, label: "Gear Rental" },
];

const TurfDetails = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const { id } = useParams();
  const navigate = useNavigate();
  const { loading, turfs } = useTurfData();
  const { averageRating } = useReviews(id);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [addKit, setAddKit] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [selectedSports, setSelectedSports] = useState([]);
  const booking = useReservation(addKit);
  const { owner, loading: ownerLoading } = useTurfOwner(id, isLoggedIn);

  if (loading) return <TurfDetailsSkeleton />;
  const turf = turfs.find((t) => t._id === id);
  if (!turf) {
    return (
      <div className="mx-auto mt-24 max-w-5xl px-4">
        <div className="alert alert-warning">Turf not found</div>
      </div>
    );
  }

  const photos = (turf.images?.length ? turf.images : [turf.image]).filter(Boolean);
  const price = Number(booking.pricePerHour || turf.pricePerHour || 0);
  const baseRate = Number(turf.pricePerHour || price || 0);
  const priceFrom = Number(turf.priceFrom ?? baseRate);
  const priceTo = Number(turf.priceTo ?? baseRate);
  const hasRange = priceFrom !== priceTo;
  const quote = booking.quote;
  const subtotal = quote?.subtotal ?? price * booking.duration;
  const convenienceFee =
    quote?.convenienceFee ?? Math.round(price * booking.duration * 0.04);
  const total = quote?.total ?? subtotal + convenienceFee + (addKit ? 100 : 0);
  const sportNames = turf.sportTypes || [];
  const info = [
    { icon: <Activity />, label: "Sports", value: sportNames.join(", ") || "Multiple sports" },
    { icon: <Clock />, label: "Open Hours", value: `${turf.openTime || "—"} – ${turf.closeTime || "—"}` },
    { icon: <ParkingCircle />, label: "Parking", value: "Available" },
    { icon: <Zap />, label: "Surface", value: "Synthetic Turf" },
  ];
  const canConfirm =
    Boolean(booking.selectedStartTime) &&
    booking.isDurationAvailable(booking.selectedStartTime, booking.duration) &&
    !booking.loading;

  const handleConfirm = () => {
    if (!isLoggedIn) return navigate("/login");
    if (!canConfirm) return;
    if (paymentMethod === "offline") {
      // Reserve the slot now and pay the turf directly at the venue.
      booking.confirmOfflineReservation();
    } else {
      // Create the Razorpay order, launch checkout and verify payment.
      booking.confirmReservation();
    }
  };

  return (
    <main className="min-h-screen text-tk-text px-4 pb-12 pt-24 sm:px-6 lg:px-8 font-ui">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-sm font-semibold hover:border-tk-accent"
          >
            <ArrowLeft size={16} /> Back to Turfs
          </button>
          <button
            onClick={() => {
              if (navigator.share)
                navigator.share({ title: turf.name, url: window.location.href });
              else navigator.clipboard?.writeText(window.location.href);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-sm font-semibold hover:border-tk-accent"
          >
            <Share2 size={16} /> Share
          </button>
        </div>

        <section>
          <div className="relative overflow-hidden rounded-3xl border border-tk-border bg-tk-surface-2">
            <div className="h-[300px] sm:h-[420px]">
              <img
                src={photos[selectedPhoto]}
                alt={`${turf.name} turf view`}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/banner-1.png";
                }}
              />
            </div>
            <div className="absolute left-3 top-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-white">
              ★ {averageRating ? averageRating.toFixed(1) : "New"}
              {averageRating ? " rating" : ""}
            </div>
            <div className="absolute bottom-3 right-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-white">
              TurfKaro
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2">
            {photos.map((photo, index) => (
              <button
                key={index}
                onClick={() => setSelectedPhoto(index)}
                className={`h-20 overflow-hidden rounded-xl border-2 ${
                  selectedPhoto === index ? "border-tk-accent" : "border-tk-border"
                }`}
              >
                <img
                  src={photo}
                  alt={`${turf.name} view ${index + 1}`}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "/banner-1.png";
                  }}
                />
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {sportNames.map((sport, i) => (
              <span
                key={`${sport}-${i}`}
                className="rounded-full bg-tk-accent-15 px-3 py-1 text-xs font-semibold text-tk-accent"
              >
                {sport}
              </span>
            ))}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            {turf.name}
          </h1>
          <p className="mt-3 flex items-start gap-2 text-sm text-tk-muted">
            <MapPin className="mt-0.5 shrink-0 text-tk-accent" size={17} />
            {turf.location}
          </p>

          <a
            href="#find-turf"
            className="flex items-center gap-3 px-5 py-3 mt-4 rounded-xl bg-tk-accent text-tk-on-accent font-semibold text-base shadow-[0_10px_30px_-10px_var(--tk-accent)] hover:scale-105 hover:shadow-[0_16px_40px_-12px_var(--tk-accent)] transition-all duration-300"
          >
            <MapPin size={24} strokeWidth={2.5} />
            <span>Find This Turf</span>
          </a>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-tk-muted">
            {turf.description}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {info.map((item, i) => (
              <div
                key={i}
                className="rounded-2xl border border-tk-border bg-tk-surface-2 p-4"
              >
                <p className="text-xs text-tk-muted">{item.label}</p>
                <div className="mt-2 flex items-center gap-2 text-sm font-semibold">
                  {React.cloneElement(item.icon, {
                    size: 16,
                    className: "text-tk-accent shrink-0",
                  })}
                  <span>{item.value}</span>
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-xl font-bold">Arena Amenities</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {amenities.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-xl border border-tk-border bg-tk-surface-2 px-4 py-3 text-sm"
              >
                <Icon size={17} className="text-tk-accent" />
                {label}
              </div>
            ))}
          </div>
        </section>

        <PricingRateCard
          turf={turf}
          dayType={booking.dayType}
          selectedStartTime={booking.selectedStartTime}
        />

        <section
          id="confirm-booking"
          className="mt-10 rounded-3xl border border-tk-border bg-tk-surface-2 p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Confirm Booking</h2>
              <p className="mt-1 text-sm text-tk-muted">
                Choose a date, start time and duration for your booking.
              </p>
              <div className="mt-2 text-sm text-tk-muted">
                {isLoggedIn ? (
                  ownerLoading ? (
                    <span>Loading owner details…</span>
                  ) : owner ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      Book this turf with{" "}
                      <IdentityHoverCard
                        name={owner.name}
                        phone={owner.phone}
                        email={owner.email}
                        avatar={owner.avatar}
                        subtitle="Turf Owner"
                      >
                        <span className="bg-tk-accent-15 inline-flex items-center gap-1.5 rounded-full border border-tk-border px-2.5 py-1 text-xs font-semibold text-tk-accent transition hover:border-tk-accent">
                          <UserRound size={13} />
                          {owner.name}
                        </span>
                      </IdentityHoverCard>
                    </span>
                  ) : (
                    <span>Owner details unavailable right now.</span>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="font-semibold text-tk-accent hover:underline"
                  >
                    Log in to see owner details
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-tk-border bg-tk-surface px-4 py-3 text-right">
              <p className="flex items-center justify-end gap-1 text-xs text-tk-muted">
                {turf.pricing?.peak?.enabled && (
                  <Flame size={12} className="text-tk-accent" />
                )}
                {hasRange ? "Hourly rates" : "Hourly rate"}
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-tk-accent tabular-nums">
                {hasRange
                  ? `${formatInr(priceFrom)} – ${formatInr(priceTo)}`
                  : formatInr(priceFrom)}
                <span className="text-sm font-normal text-tk-muted">/hr</span>
              </p>
              {hasRange && (
                <p className="mt-0.5 text-[11px] text-tk-muted">
                  varies by day &amp; time
                </p>
              )}
            </div>
          </div>

          {sportNames.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold">Select Sport &amp; Pitch</p>
              <div className="flex flex-wrap gap-2">
                {sportNames.map((sport) => {
                  const checked = selectedSports.includes(sport);
                  return (
                    <button
                      type="button"
                      key={sport}
                      onClick={() =>
                        setSelectedSports((prev) =>
                          checked
                            ? prev.filter((s) => s !== sport)
                            : [...prev, sport]
                        )
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                        checked
                          ? "border-tk-accent bg-tk-accent-15 text-tk-accent"
                          : "border-tk-border bg-tk-surface"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border text-xs ${
                          checked
                            ? "border-tk-accent bg-tk-accent text-tk-on-accent"
                            : "border-tk-border"
                        }`}
                      >
                        {checked ? "✓" : ""}
                      </span>
                      {sport}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6">
            <DateSelection
              selectedDate={booking.selectedDate}
              handleDateChange={booking.handleDateChange}
            />
          </div>

          <div className="mt-6">
            <TimeSelection
              availableTimes={booking.availableTimes}
              selectedStartTime={booking.selectedStartTime}
              handleTimeSelection={booking.handleTimeSelection}
              isTimeSlotBooked={booking.isTimeSlotBooked}
              timeSlots={booking.timeSlots}
              duration={booking.duration}
              dayPrices={booking.dayPrices}
              dayType={booking.dayType}
            />
          </div>

          {booking.selectedStartTime && (
            <DurationSelection
              selectedStartTime={booking.selectedStartTime}
              duration={booking.duration}
              handleDurationChange={booking.handleDurationChange}
              isDurationAvailable={booking.isDurationAvailable}
            />
          )}

          <button
            onClick={() => setAddKit(!addKit)}
            className={`mt-5 flex w-full items-center justify-between rounded-xl border px-3 py-3 text-sm ${
              addKit
                ? "border-tk-accent bg-tk-accent-10"
                : "border-tk-border bg-tk-surface"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`h-4 w-4 rounded-full border ${
                  addKit ? "border-tk-accent bg-tk-accent" : "border-tk-border"
                }`}
              />
              {"Add Stumps, Bat & Match Ball"}
            </span>
            <span className="font-semibold text-tk-accent">+₹100</span>
          </button>

          {booking.selectedStartTime && booking.duration > 0 && (
            <ReservationSummary
              selectedDate={booking.selectedDate}
              selectedStartTime={booking.selectedStartTime}
              duration={booking.duration}
              pricePerHour={price}
              quote={quote}
              addKit={addKit}
            />
          )}

          <div className="mt-5">
            <p className="mb-2 text-sm font-semibold">Payment method</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("online")}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  paymentMethod === "online"
                    ? "border-tk-accent bg-tk-accent-10"
                    : "border-tk-border bg-tk-surface"
                }`}
              >
                <CreditCard
                  size={20}
                  className={
                    paymentMethod === "online" ? "text-tk-accent" : "text-tk-muted"
                  }
                />
                <span>
                  <span className="block text-sm font-semibold">Pay Online</span>
                  <span className="block text-xs text-tk-muted">
                    Secure Razorpay checkout
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("offline")}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  paymentMethod === "offline"
                    ? "border-tk-accent bg-tk-accent-10"
                    : "border-tk-border bg-tk-surface"
                }`}
              >
                <Banknote
                  size={20}
                  className={
                    paymentMethod === "offline" ? "text-tk-accent" : "text-tk-muted"
                  }
                />
                <span>
                  <span className="block text-sm font-semibold">
                    Pay at Turf (Offline)
                  </span>
                  <span className="block text-xs text-tk-muted">
                    Reserve now, pay at the venue
                  </span>
                </span>
              </button>
            </div>
          </div>

          <button
            onClick={handleConfirm}
            disabled={!canConfirm}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-tk-accent py-3 text-sm font-bold text-tk-on-accent transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {booking.loading ? (
              <>
                <span className="loading loading-spinner loading-sm" />{" "}
                Processing booking...
              </>
            ) : (
              <>
                <Zap size={16} />{" "}
                {paymentMethod === "offline"
                  ? `Reserve Slot · Pay ${formatInr(total)} at Turf`
                  : `Confirm Booking · ${formatInr(total)}`}
              </>
            )}
          </button>
          <p className="mt-3 text-center text-xs text-tk-muted">
            {paymentMethod === "offline"
              ? "No online payment now — pay the full amount at the turf when you play."
              : "You will proceed directly to secure Razorpay checkout."}
          </p>
        </section>

        <TurfLocation turf={turf} />

        <section className="mt-10">
          <Reviews turfId={id} />
        </section>
      </div>
    </main>
  );
};

export default TurfDetails;
