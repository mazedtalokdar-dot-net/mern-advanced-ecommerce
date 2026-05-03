import mongoose, { Schema, type Document } from "mongoose";

// 1. TypeScript Interface (For Code Editor Auto-complete)
export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  sku: string; // Crucial: Tells us exactly which size/color they bought
  name: string;
  quantity: number;
  price: number;
}

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId; // The customer who bought it
  orderItems: IOrderItem[];
  shippingAddress: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
    phone: string; // 🟢 টাইপস্ক্রিপ্ট ইন্টারফেসেও ঠিক করে দিলাম
  };
  totalPrice: number;
  isPaid: boolean;
  status: string;
  statusHistory: { status: string; changedAt: Date }[];
  isRestocked: boolean;
}

// 2. Mongoose Schema (For Actual Database Validation)
const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },

    orderItems: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
          ref: "Product",
        },
        sku: { type: String, required: true },
        name: { type: String, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
      },
    ],

    shippingAddress: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true },
      phone: { type: String, required: true }, // 🟢 MAGIC FIX: P ছোট হাতের করে দেওয়া হয়েছে!
    },

    totalPrice: {
      type: Number,
      required: true,
      default: 0.0,
    },

    isPaid: {
      type: Boolean,
      required: true,
      default: false,
    },

    status: {
      type: String,
      enum: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Pending",
    },

    statusHistory: [
      {
        status: { type: String, required: true },
        changedAt: { type: Date, required: true },
      },
    ],

    isRestocked: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

export default mongoose.model<IOrder>("Order", orderSchema);
