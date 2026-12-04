import mongoose from "mongoose";
const schema = new mongoose.Schema({ booking:{type:mongoose.Schema.Types.ObjectId,ref:"Booking",required:true}, scheduledFor:{type:Date,required:true}, channel:{type:String,enum:["email","whatsapp"],default:"email"}, status:{type:String,enum:["pending","sent","failed"],default:"pending"}, attempts:{type:Number,default:0} },{timestamps:true});
export default mongoose.model("Reminder",schema);
