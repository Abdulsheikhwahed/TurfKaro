import mongoose from "mongoose";
const schema = new mongoose.Schema({
  turf:{type:mongoose.Schema.Types.ObjectId,ref:"Turf",required:true},
  booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking",required:true},
  host:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
  sport:{type:String,required:true},
  playersNeeded:{type:Number,min:1,max:30,required:true},
  details:{type:String,default:""},
  joined:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}],
  status:{type:String,enum:["open","closed"],default:"open"}
},{timestamps:true});
export default mongoose.model("MatchPost",schema);
