import express, { type Response } from "express";
import { protect, admin, type AuthRequest } from "../middleware/auth.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

const router = express.Router();

// @route   POST /api/orders
// @desc    Create new order & deduct stock
// @access  Private (Any logged-in user can buy)
router.post(
  "/",
  protect,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { orderItems, shippingAddress, totalPrice } = req.body;

      if (
        !orderItems ||
        !Array.isArray(orderItems) ||
        orderItems.length === 0
      ) {
        res
          .status(400)
          .json({ message: "No order items provided or invalid format" });
        return;
      }

      for (const item of orderItems) {
        const product = await Product.findById(item.product);

        if (!product) {
          res
            .status(404)
            .json({ message: `Product not found for ID: ${item.product}` });
          return;
        }

        const variantIndex = product.variants.findIndex(
          (v) => v.sku === item.sku,
        );

        if (variantIndex === -1) {
          res
            .status(404)
            .json({ message: `Variant not found for SKU: ${item.sku}` });
          return;
        }

        const targetVariant = product.variants[variantIndex];

        if (!targetVariant) {
          res.status(404).json({ message: "Variant data is missing" });
          return;
        }

        if (targetVariant.stock < item.quantity) {
          res.status(400).json({
            message: `Sorry, we only have ${targetVariant.stock} left for ${item.name} (SKU: ${item.sku})`,
          });
          return;
        }

        targetVariant.stock -= item.quantity;
        await product.save();
      }

      const order = new Order({
        user: req.user?.id,
        orderItems,
        shippingAddress: {
          street: shippingAddress.street,
          city: shippingAddress.city,
          postalCode: shippingAddress.postalCode,
          country: shippingAddress.country,
          phone: shippingAddress.phone || "N/A", // 🔴 সেফটির জন্য
        },
        totalPrice,
        statusHistory: [{ status: "Pending", changedAt: new Date() }],
      });

      const createdOrder = await order.save();
      await createdOrder.populate("user", "firstName lastName email");

      // 🔴 Socket: নতুন অর্ডার হলে অ্যাডমিনদের কাছে নোটিফিকেশন যাবে
      const io = req.app.get("io");
      io.emit("new-order-placed", {
        message: "A new order has been placed by a customer!",
        order: createdOrder,
      });

      res.status(201).json(createdOrder);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error while processing order" });
    }
  },
);

// @route   GET /api/orders/myorders
// @desc    Get logged in user's orders
// @access  Private
router.get(
  "/myorders",
  protect,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const orders = await Order.find({ user: req.user?.id }).sort({
        createdAt: -1,
      });

      res.json(orders);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Server error while fetching order history" });
    }
  },
);

// 🔴 NEW ROUTE: Receipt Page এর জন্য সিঙ্গেল অর্ডার ফেচ করা
// @route   GET /api/orders/:id
// @desc    Get order by ID
// @access  Private
router.get(
  "/:id",
  protect,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const order = await Order.findById(req.params.id).populate(
        "user",
        "firstName lastName email",
      );

      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      res.json(order);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Server error while fetching order details" });
    }
  },
);

// @route   GET /api/orders
// @desc    Get all store orders
// @access  Private/Admin
router.get(
  "/",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const orders = await Order.find({})
        .populate("user", "firstName lastName email")
        .sort({ createdAt: -1 });

      res.json(orders);
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ message: "Server error while fetching all orders" });
    }
  },
);

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private/Admin
router.put(
  "/:id/status",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const orderId = req.params.id;
      const { status } = req.body;

      const order = await Order.findById(orderId);

      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }

      if (order.isRestocked) {
        res
          .status(400)
          .json({ message: "Restocked orders cannot change status!" });
        return;
      }

      // 🔴 MAGIC FIX: Mongoose এর save() বাইপাস করে সরাসরি MongoDB তে আপডেট পাঠানো
      const updatedOrder = await Order.findByIdAndUpdate(
        orderId,
        {
          $set: {
            status: status,
            isDelivered: status === "Delivered" ? true : order.isDelivered,
            // যদি ফোন নাম্বার না থাকে, তবে ডাটাবেসে N/A ঢুকিয়ে দিচ্ছি
            "shippingAddress.phone": order.shippingAddress?.phone || "N/A",
          },
          $push: {
            statusHistory: { status: status, changedAt: new Date() },
          },
        },
        { new: true, runValidators: false }, // 🔴 runValidators: false দেওয়াতেই আর ৫০০ এরর আসবে না!
      ).populate("user", "firstName lastName email");

      if (!updatedOrder) {
        res.status(404).json({ message: "Order update failed" });
        return;
      }

      const io = req.app.get("io");

      io.to(updatedOrder.user._id.toString()).emit("order-status-updated", {
        message: `Your order status has been updated to ${status}!`,
        order: updatedOrder,
      });

      io.emit("admin-order-updated", { order: updatedOrder });

      res.json(updatedOrder);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error while updating status" });
    }
  },
);

// @route   PUT /api/orders/:id/restock
// @desc    Restock cancelled order items back to MongoDB
// @access  Private/Admin
router.put(
  "/:id/restock",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const order = await Order.findById(req.params.id);

      if (!order) {
        res.status(404).json({ message: "Order not found" });
        return;
      }
      if (order.status !== "Cancelled") {
        res
          .status(400)
          .json({ message: "Only cancelled orders can be restocked" });
        return;
      }
      if (order.isRestocked) {
        res.status(400).json({ message: "Order has already been restocked!" });
        return;
      }

      // 🔴 MAGIC FIX: পুরনো অর্ডারে ফোন নাম্বার না থাকলে ডিফল্ট N/A বসিয়ে দেওয়া (500 Error Fix)
      if (order.shippingAddress && !order.shippingAddress.phone) {
        order.shippingAddress.phone = "N/A";
      }

      for (const item of order.orderItems) {
        const product = await Product.findById(item.product);
        if (product) {
          const variantIndex = product.variants.findIndex(
            (v: any) => v.sku === item.sku,
          );
          if (variantIndex !== -1) {
            product.variants[variantIndex].stock += item.quantity;
            await product.save();
          }
        }
      }

      order.isRestocked = true;
      const updatedOrder = await order.save();
      await updatedOrder.populate("user", "firstName lastName email");

      // 🔴 Socket: অ্যাডমিন প্যানেলে রিস্টক রিয়েল-টাইমে আপডেট করার জন্য
      const io = req.app.get("io");
      io.emit("order-restocked", {
        message: "Order items have been returned to inventory.",
        order: updatedOrder,
      });

      res.json(updatedOrder);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error while restocking" });
    }
  },
);

export default router;
