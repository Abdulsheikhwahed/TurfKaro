import mongoose from "mongoose";
const timeSlotSchema = new mongoose.Schema({
 turf:{type:mongoose.Schema.Types.ObjectId,ref:"Turf",required:true},
 startTime:{type:Date,required:true}, endTime:{type:Date,required:true},
 status:{type:String,enum:["booked","blocked"],default:"booked"},
 booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking"},
 blockReason:{type:String,default:""},
},{timestamps:true});
timeSlotSchema.index({turf:1,startTime:1,endTime:1});
export default mongoose.model("TimeSlot",timeSlotSchema);
