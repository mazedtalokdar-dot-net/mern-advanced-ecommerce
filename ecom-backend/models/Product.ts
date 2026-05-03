import mongoose, { Schema, type Document } from "mongoose";

export interface IVariant {
  color: string;
  size: string;
  sku: string;
  stock: number;
  image?: string; // 🔴 NEW: প্রতিটি ভেরিয়েন্টের নিজস্ব ছবি
}

export interface IProduct extends Document {
  name: string;
  description: string;
  category: mongoose.Types.ObjectId;
  basePrice: number;
  variants: IVariant[];
  isActive: {
    type: Boolean;
    default: true;
  };
}

const VariantSchema: Schema = new Schema({
  color: { type: String, required: true },
  size: { type: String, required: true },
  sku: { type: String, required: true, unique: true },
  stock: { type: Number, required: true, min: 0 },
  image: { type: String }, // 🔴 ডাটাবেস স্কিমাতে ছবি যোগ করা হলো
});

const ProductSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    basePrice: { type: Number, required: true },
    variants: [VariantSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model<IProduct>("Product", ProductSchema);
