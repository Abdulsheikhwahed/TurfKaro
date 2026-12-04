import mongoose from "mongoose";
const schema = new mongoose.Schema({
 code:{type:String,unique:true,required:true}, discountType:{type:String,enum:["percent","fixed"],required:true},
 value:{type:Number,required:true,min:0}, minSpend:{type:Number,default:0}, expiresAt:{type:Date}, usageLimit:{type:Number}, usedCount:{type:Number,default:0}, active:{type:Boolean,default:true},
 owner:{type:mongoose.Schema.Types.ObjectId,ref:"Owner"}
},{timestamps:true});
export default mongoose.model("Coupon",schema);
