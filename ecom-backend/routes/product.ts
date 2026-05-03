import express, { type Request, type Response } from "express";
import mongoose from "mongoose"; // 🔴 Transaction এর জন্য Mongoose ইমপোর্ট
import { protect, admin, type AuthRequest } from "../middleware/auth.js";
import { uploadMiddleware } from "../middleware/upload.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";

const router = express.Router();

// @route   POST /api/products
// @desc    Create a master product with variant images (With Transaction)
// @access  Private/Admin
router.post(
  "/",
  protect,
  admin,
  uploadMiddleware("products").any(),
  async (req: AuthRequest, res: Response): Promise<void> => {
    // 🔴 1. Start Session & Transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 🔴 isActive রিসিভ করা হলো
      const { name, description, category, basePrice, isActive } = req.body;
      let { variants } = req.body;

      if (typeof variants === "string") {
        variants = JSON.parse(variants);
      }

      // Validate category within session
      const categoryExists = await Category.findById(category).session(session);
      if (!categoryExists) {
        throw new Error("Category not found."); // Error throw করলে সরাসরি catch ব্লকে চলে যাবে
      }

      // Image Handling Logic
      if (req.files && Array.isArray(req.files)) {
        req.files.forEach((file) => {
          if (file.fieldname.startsWith("variantImage_")) {
            const index = parseInt(file.fieldname.split("_")[1]);
            if (variants[index]) {
              variants[index].image = `/Images/products/${file.filename}`;
            }
          }
        });
      }

      const product = new Product({
        name,
        description,
        category,
        basePrice: Number(basePrice),
        variants: variants || [],
        // 🔴 স্ট্রিং বা বুলিয়ান যাই আসুক, সেটাকে ঠিকমতো কনভার্ট করে সেভ করা
        isActive: isActive === "true" || isActive === true,
      });

      // 🔴 2. Save product passing the session
      const createdProduct = await product.save({ session });

      // 🔴 3. Commit Transaction
      await session.commitTransaction();
      session.endSession();

      // REAL-TIME: Notify all clients
      const io = req.app.get("io");
      if (io) {
        await createdProduct.populate("category", "name slug");
        io.emit("new-product-added", {
          message: `🔥 New Arrival: ${createdProduct.name} is now available!`,
          product: createdProduct,
        });
      }

      res.status(201).json(createdProduct);
    } catch (error: any) {
      // 🔴 4. Rollback (Abort) Transaction on Error
      await session.abortTransaction();
      session.endSession();

      console.error(error);
      if (error.code === 11000) {
        res
          .status(400)
          .json({ message: "A variant with this Auto-SKU already exists." });
        return;
      }
      res.status(500).json({
        message: error.message || "Server error while creating product",
      });
    }
  },
);

// @route   GET /api/products
// @desc    Fetch products (Admins see all, Users see only active ones)
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    // 🔴 যদি অ্যাডমিন প্যানেল থেকে ?all=true রিকোয়েস্ট আসে, তবে সব দেখাবে, না হলে শুধু isActive: true দেখাবে
    const query = req.query.all === "true" ? {} : { isActive: true };

    const products = await Product.find(query)
      .populate("category", "name slug")
      .sort({ createdAt: -1 }); // নতুনগুলো আগে দেখাবে
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error while fetching products" });
  }
});

// @route   GET /api/products/:id
// @desc    Fetch a single product by ID
router.get("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "category",
      "name slug",
    );
    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    res.json(product);
  } catch (error: any) {
    console.error(error);
    if (error.kind === "ObjectId") {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    res.status(500).json({ message: "Server error while fetching product" });
  }
});

// @route   DELETE /api/products/:id
// @desc    Delete a product completely (With Transaction)
// @access  Private/Admin
router.delete(
  "/:id",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const product = await Product.findById(req.params.id).session(session);

      if (!product) {
        throw new Error("Product not found");
      }

      // 🔴 Delete passing the session
      await product.deleteOne({ session });

      await session.commitTransaction();
      session.endSession();

      // REAL-TIME: Notify clients to remove this product from UI
      const io = req.app.get("io");
      if (io) io.emit("product-deleted", req.params.id);

      res.json({ message: "Product removed successfully" });
    } catch (error: any) {
      await session.abortTransaction();
      session.endSession();
      console.error(error);
      res.status(500).json({
        message: error.message || "Server error while deleting product",
      });
    }
  },
);

// @route   PUT /api/products/:id
// @desc    Update a product details & variants (With Transaction)
// @access  Private/Admin
router.put(
  "/:id",
  protect,
  admin,
  uploadMiddleware("products").any(),
  async (req: AuthRequest, res: Response): Promise<void> => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 🔴 isActive রিসিভ করা হলো
      const { name, description, category, basePrice, isActive } = req.body;
      let { variants } = req.body;

      if (typeof variants === "string") {
        variants = JSON.parse(variants);
      }

      const product = await Product.findById(req.params.id).session(session);

      if (!product) {
        throw new Error("Product not found");
      }

      // 🔴 IMAGE HANDLING: নতুন ছবি দিলে আগেরটা রিপ্লেস হবে, না দিলে আগেরটাই থাকবে
      if (req.files && Array.isArray(req.files)) {
        req.files.forEach((file) => {
          if (file.fieldname.startsWith("variantImage_")) {
            const index = parseInt(file.fieldname.split("_")[1]);
            if (variants[index]) {
              variants[index].image = `/Images/products/${file.filename}`;
            }
          }
        });
      }

      product.name = name || product.name;
      product.description = description || product.description;
      product.category = category || product.category;
      product.basePrice = basePrice ? Number(basePrice) : product.basePrice;
      product.variants = variants || product.variants;

      // 🔴 স্ট্যাটাস আপডেট করার লজিক
      if (isActive !== undefined) {
        product.isActive = isActive === "true" || isActive === true;
      }

      const updatedProduct = await product.save({ session });

      await session.commitTransaction();
      session.endSession();

      // REAL-TIME UPDATE
      const io = req.app.get("io");
      if (io) {
        await updatedProduct.populate("category", "name slug");
        io.emit("product-updated", { product: updatedProduct });
      }

      res.json(updatedProduct);
    } catch (error: any) {
      await session.abortTransaction();
      session.endSession();
      console.error(error);
      res.status(500).json({
        message: error.message || "Server error while updating product",
      });
    }
  },
);

export default router;
