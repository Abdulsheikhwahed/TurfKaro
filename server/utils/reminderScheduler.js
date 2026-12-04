import Reminder from "../models/reminder.model.js";
import Booking from "../models/booking.model.js";
import TimeSlot from "../models/timeSlot.model.js";
import User from "../models/user.model.js";
import Turf from "../models/turf.model.js";
import generateEmail from "./generateEmail.js";

let running=false;
export async function processReminders(){if(running)return;running=true;try{const due=await Reminder.find({status:"pending",scheduledFor:{$lte:new Date()}}).limit(25);for(const r of due){try{const b=await Booking.findById(r.booking);if(!b||b.cancelledAt){r.status="failed";await r.save();continue;}const [slot,user,turf]=await Promise.all([TimeSlot.findById(b.timeSlot),User.findById(b.user),Turf.findById(b.turf)]);if(!slot||!user?.email){r.status="failed";await r.save();continue;}await generateEmail(user.email,"TurfKaro booking reminder",`<h2>Booking reminder</h2><p>Your booking at ${turf?.name||"your turf"} is coming up.</p><p>Starts: ${slot.startTime.toLocaleString()}</p><p>Ends: ${slot.endTime.toLocaleString()}</p>`);r.status="sent";r.attempts+=1;await r.save();}catch(err){r.attempts+=1;if(r.attempts>=3)r.status="failed";await r.save();console.error("Reminder failed",err.message);}}}catch(e){console.error("Reminder scheduler error",e.message);}finally{running=false;}}
export function startReminderScheduler(){processReminders();setInterval(processReminders,60_000);}
