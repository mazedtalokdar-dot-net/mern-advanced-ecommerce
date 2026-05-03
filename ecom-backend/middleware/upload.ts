import multer from "multer";
import path from "path";
import fs from "fs";

// A factory function that takes a folder name and returns a configured Multer instance
export const uploadMiddleware = (folderName: string) => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      // 1. Define the dynamic path: e.g., 'Images/products'
      const uploadPath = path.join(process.cwd(), "Images", folderName);

      // 2. Check if the folder exists. If not, create it automatically.
      if (!fs.existsSync(uploadPath)) {
        fs.mkdirSync(uploadPath, { recursive: true });
      }

      // 3. Tell Multer to save the file in this path
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      // 4. Generate a unique, safe string for the file name
      // Example: 16987654321-sample.jpg
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const extension = path.extname(file.originalname);
      const safeFilename = file.fieldname + "-" + uniqueSuffix + extension;

      cb(null, safeFilename);
    },
  });

  // Optional but recommended: Filter out non-image files
  const fileFilter = (
    req: any,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback,
  ) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"));
    }
  };

  return multer({ storage, fileFilter });
};
