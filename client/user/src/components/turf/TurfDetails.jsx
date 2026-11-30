import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import useTurfData from "../../hooks/useTurfData";
import useReviews from "../../hooks/useReviews";
import Reviews from "../reviews/Reviews";
import TurfDetailsSkeleton from "../ui/TurfDetailsSkeleton";
import { MapPin, Clock, Activity, IndianRupee, ArrowLeft, Share2, Sun, Droplets, Armchair, BriefcaseMedical, Users, Wrench, Zap, ParkingCircle, CalendarDays } from "lucide-react";

const TurfDetails = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const { id } = useParams();
  const navigate = useNavigate();
  const { loading, turfs } = useTurfData();
  const { averageRating } = useReviews(id);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [selectedDate, setSelectedDate] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(1);
  const [addKit, setAddKit] = useState(false);
  const dates = useMemo(() => [0, 1, 2].map((offset) => { const d = new Date(); d.setDate(d.getDate()+offset); return d; }), []);

  if (loading) return <TurfDetailsSkeleton />;
  const turf = turfs.find((t) => t._id === id);
  if (!turf) return <div className="mx-auto mt-24 max-w-5xl px-4"><div className="alert alert-warning">Turf not found</div></div>;

  const photos = [turf.image || "/banner-1.png", turf.image || "/banner-2.jpeg", turf.image || "/banner-3.jpeg"];
  const handleReservation = () => navigate(isLoggedIn ? `/auth/reserve/${id}` : "/login");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${turf.name}, ${turf.location}`)}`;
  const dateLabel = (date, index) => index === 0 ? `Today, ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const slots = ["06:00 PM – 07:00 PM", "07:00 PM – 08:00 PM", "08:00 PM – 09:00 PM", "09:00 PM – 10:00 PM"];
  const price = Number(turf.pricePerHour || 0);
  const convenienceFee = Math.round(price * 0.04);
  const total = price + convenienceFee + (addKit ? 100 : 0);
  const sportNames = turf.sportTypes || [];
  const info = [
    { icon: <Activity />, label: "Sports", value: sportNames.join(", ") || "Multiple sports" },
    { icon: <Clock />, label: "Open Hours", value: `${turf.openTime || "—"} – ${turf.closeTime || "—"}` },
    { icon: <ParkingCircle />, label: "Parking", value: "Available" },
    { icon: <Zap />, label: "Surface", value: "Synthetic Turf" },
  ];
  const amenities = [{ icon: Sun, label: "LED Floodlights" }, { icon: Droplets, label: "Water" }, { icon: Armchair, label: "Seating" }, { icon: BriefcaseMedical, label: "First Aid" }, { icon: Users, label: "Washrooms" }, { icon: Wrench, label: "Gear Rental" }];

  return (
    <main className="min-h-screen bg-tk-bg text-tk-text px-4 pb-12 pt-24 sm:px-6 lg:px-8 font-ui">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-sm font-semibold hover:border-tk-accent"><ArrowLeft size={16}/> Back to Turfs</button>
          <div className="flex gap-2"><a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-sm font-semibold hover:border-tk-accent"><MapPin size={16}/> View on Map</a><button onClick={() => { if (navigator.share) navigator.share({ title: turf.name, url: window.location.href }); else navigator.clipboard?.writeText(window.location.href); }} className="inline-flex items-center gap-2 rounded-full border border-tk-border bg-tk-surface-2 px-4 py-2 text-sm font-semibold hover:border-tk-accent"><Share2 size={16}/> Share</button></div>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[1.55fr_1fr]">
          <section className="min-w-0">
            <div className="relative overflow-hidden rounded-3xl border border-tk-border bg-tk-surface-2">
              <div className="h-[300px] sm:h-[420px]"><img src={photos[selectedPhoto]} alt={`${turf.name} turf view`} className="h-full w-full object-cover" onError={(e)=>{e.currentTarget.src="/banner-1.png";}}/></div>
              <div className="absolute left-3 top-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-white">★ {averageRating ? averageRating.toFixed(1) : "New"}{averageRating ? " rating" : ""}</div>
              <div className="absolute bottom-3 right-3 rounded-full bg-black/80 px-3 py-1 text-xs font-semibold text-white">TurfKaro</div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {photos.map((photo, index) => <button key={index} onClick={()=>setSelectedPhoto(index)} className={`h-20 overflow-hidden rounded-xl border-2 ${selectedPhoto===index ? "border-tk-accent" : "border-tk-border"}`}><img src={photo} alt={`${turf.name} view ${index+1}`} className="h-full w-full object-cover" onError={(e)=>{e.currentTarget.src="/banner-1.png";}}/></button>)}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">{sportNames.map((sport,i)=><span key={`${sport}-${i}`} className="rounded-full bg-tk-accent/15 px-3 py-1 text-xs font-semibold text-tk-accent">{sport}</span>)}</div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{turf.name}</h1>
            <p className="mt-3 flex items-start gap-2 text-sm text-tk-muted"><MapPin className="mt-0.5 shrink-0 text-tk-accent" size={17}/>{turf.location}</p>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-tk-muted">{turf.description}</p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{info.map((item,i)=><div key={i} className="rounded-2xl border border-tk-border bg-tk-surface-2 p-4"><p className="text-xs text-tk-muted">{item.label}</p><div className="mt-2 flex items-center gap-2 text-sm font-semibold">{React.cloneElement(item.icon,{size:16,className:"text-tk-accent shrink-0"})}<span>{item.value}</span></div></div>)}</div>
            <h2 className="mt-8 text-xl font-bold">Arena Amenities</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{amenities.map(({icon:Icon,label})=><div key={label} className="flex items-center gap-3 rounded-xl border border-tk-border bg-tk-surface-2 px-4 py-3 text-sm"><Icon size={17} className="text-tk-accent"/>{label}</div>)}</div>
            <div className="mt-8"><Reviews turfId={id}/></div>
          </section>
          <aside className="rounded-3xl border border-tk-border bg-tk-surface-2 p-5 sm:p-6 lg:sticky lg:top-24">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-tk-muted">Base Hourly Rate</p><p className="mt-1 text-3xl font-bold text-tk-accent">₹{price}<span className="text-sm font-normal text-tk-muted">/hr</span></p></div><span className="rounded-full bg-tk-accent/15 px-3 py-1 text-xs font-semibold text-tk-accent">Instant Confirm</span></div>
            <div className="my-5 border-t border-tk-border"/>
            <label className="mb-2 block text-sm font-semibold">Select Sport &amp; Pitch</label><select className="w-full rounded-xl border border-tk-border bg-tk-surface px-3 py-2 text-sm" defaultValue={sportNames[0] || ""}>{sportNames.map((s,i)=><option key={i}>{s}</option>)}</select>
            <div className="mt-5"><div className="mb-2 flex items-center gap-2 text-sm font-semibold"><CalendarDays size={16}/> Select Date</div><div className="grid grid-cols-3 gap-1.5">{dates.map((date,i)=><button key={i} onClick={()=>setSelectedDate(i)} className={`rounded-xl border px-2 py-2 text-center text-xs ${selectedDate===i?"border-tk-accent bg-tk-accent/15 text-tk-accent font-semibold":"border-tk-border bg-tk-surface"}`}>{dateLabel(date,i)}</button>)}</div></div>
            <div className="mt-5"><div className="mb-2 flex items-center justify-between text-sm font-semibold"><span>Select Time Slot</span><span className="text-xs text-tk-accent">slots available</span></div><div className="grid grid-cols-2 gap-1.5">{slots.map((slot,i)=><button key={slot} onClick={()=>setSelectedSlot(i)} className={`rounded-xl border px-2 py-2.5 text-xs ${selectedSlot===i?"border-tk-accent bg-tk-accent/15 text-tk-accent font-semibold":"border-tk-border bg-tk-surface"}`}>{slot}</button>)}</div></div>
            <div className="mt-5 grid grid-cols-2 gap-3"><label className="text-xs text-tk-muted">Captain Name<input className="mt-1 w-full rounded-xl border border-tk-border bg-tk-surface px-3 py-2 text-sm text-tk-text" placeholder="Your name"/></label><label className="text-xs text-tk-muted">Phone Number<input className="mt-1 w-full rounded-xl border border-tk-border bg-tk-surface px-3 py-2 text-sm text-tk-text" placeholder="Phone number" inputMode="tel"/></label></div>
            <button onClick={()=>setAddKit(!addKit)} className={`mt-5 flex w-full items-center justify-between rounded-xl border px-3 py-3 text-sm ${addKit?"border-tk-accent bg-tk-accent/10":"border-tk-border bg-tk-surface"}`}><span className="flex items-center gap-2"><span className={`h-4 w-4 rounded-full border ${addKit?"border-tk-accent bg-tk-accent":"border-tk-border"}`}/>{"Add Stumps, Bat & Match Ball"}</span><span className="font-semibold text-tk-accent">+₹100</span></button>
            <div className="mt-5 space-y-2 border-t border-tk-border pt-4 text-sm"><div className="flex justify-between text-tk-muted"><span>Pitch Fee (1 hr)</span><span>₹{price.toLocaleString("en-IN")}</span></div><div className="flex justify-between text-tk-muted"><span>Convenience Fee</span><span>₹{convenienceFee}</span></div>{addKit&&<div className="flex justify-between text-tk-muted"><span>Equipment Kit</span><span>₹100</span></div>}<div className="flex justify-between text-base font-bold"><span>Total Payable</span><span className="text-tk-accent">₹{total.toLocaleString("en-IN")}</span></div></div>
            <button onClick={handleReservation} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-tk-accent py-3 text-sm font-bold text-tk-on-accent transition hover:brightness-95"><Zap size={16}/> Confirm Booking · ₹{total.toLocaleString("en-IN")}</button>
            <p className="mt-3 text-center text-xs text-tk-muted">Your selected slot and booking details will be confirmed in the reservation flow.</p>
          </aside>
        </div>
      </div>
    </main>
  );
};
export default TurfDetails;
