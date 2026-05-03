import express, { type Request, type Response } from "express";
import { protect, admin, type AuthRequest } from "../middleware/auth.js";
import Category from "../models/Category.js";

const router = express.Router();

// @route   POST /api/categories
// @desc    Create a new category
// @access  Private/Admin
router.post(
  "/",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, parentCategory } = req.body;

      // Automatically generate a URL-friendly slug (e.g., "Premium Loafer" -> "premium-loafer")
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      // Check if category already exists
      const categoryExists = await Category.findOne({ slug });
      if (categoryExists) {
        res.status(400).json({ message: "Category already exists" });
        return;
      }

      const category = new Category({
        name,
        slug,
        parentCategory: parentCategory || null,
      });

      const createdCategory = await category.save();
      res.status(201).json(createdCategory);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error while creating category" });
    }
  },
);

// @route   GET /api/categories
// @desc    Get all categories
// @access  Public
router.get("/", async (req: Request, res: Response): Promise<void> => {
  try {
    // Populate the parentCategory so we can see the full tree structure
    const categories = await Category.find({}).populate(
      "parentCategory",
      "name slug",
    );
    res.json(categories);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error while fetching categories" });
  }
});

// @route   GET /api/categories/:id
// @desc    Get a single category by ID
// @access  Public
router.get("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const category = await Category.findById(req.params.id).populate(
      "parentCategory",
      "name slug",
    );

    if (!category) {
      res.status(404).json({ message: "Category not found" });
      return;
    }

    res.json(category);
  } catch (error: any) {
    console.error(error);
    if (error.kind === "ObjectId") {
      res.status(404).json({ message: "Category not found" });
      return;
    }
    res.status(500).json({ message: "Server error while fetching category" });
  }
});

// @route   PUT /api/categories/:id
// @desc    Update a category
// @access  Private/Admin
router.put(
  "/:id",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, parentCategory } = req.body;

      const category = await Category.findById(req.params.id);

      if (!category) {
        res.status(404).json({ message: "Category not found" });
        return;
      }

      // If name is updated, generate a new slug
      if (name) {
        category.name = name;
        category.slug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "");
      }

      // Update parentCategory if provided in the request (even if it's null to remove it)
      if (parentCategory !== undefined) {
        category.parentCategory = parentCategory || null;
      }

      const updatedCategory = await category.save();
      res.json(updatedCategory);
    } catch (error: any) {
      console.error(error);
      // Handle Duplicate Slug Error (If admin renames to an existing category name)
      if (error.code === 11000) {
        res
          .status(400)
          .json({ message: "A category with this name already exists" });
        return;
      }
      res.status(500).json({ message: "Server error while updating category" });
    }
  },
);

// @route   DELETE /api/categories/:id
// @desc    Delete a category
// @access  Private/Admin
router.delete(
  "/:id",
  protect,
  admin,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const category = await Category.findById(req.params.id);

      if (!category) {
        res.status(404).json({ message: "Category not found" });
        return;
      }

      // 🔴 Optional/Advanced Logic:
      // If you have sub-categories, you might want to set their parentCategory to null here before deleting this one.
      // Or check if products are currently using this category and prevent deletion.

      await category.deleteOne();
      res.json({ message: "Category removed successfully" });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ message: "Server error while deleting category" });
    }
  },
);

export default router;
