import mongoose from "mongoose";
const schema = new mongoose.Schema({ owner:{type:mongoose.Schema.Types.ObjectId,ref:"Owner",required:true}, turf:{type:mongoose.Schema.Types.ObjectId,ref:"Turf"}, name:{type:String,required:true}, description:{type:String,default:""}, price:{type:Number,required:true}, durationDays:{type:Number,required:true}, discountPercent:{type:Number,default:0}, active:{type:Boolean,default:true} },{timestamps:true});
export default mongoose.model("Membership",schema);
