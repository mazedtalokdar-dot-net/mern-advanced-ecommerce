import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import type { IProduct } from "../types/types";
import { socket } from "../socket";
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  CircularProgress,
  Box,
  Chip,
} from "@mui/material";

// ==========================================
// ProductCardComponent
// ==========================================
const ProductCardComponent = ({ product }: { product: IProduct }) => {
  const defaultImage =
    product.variants && product.variants.length > 0 && product.variants[0].image
      ? `http://localhost:5000${product.variants[0].image}`
      : null;

  const [currentImage, setCurrentImage] = useState<string | null>(defaultImage);

  const uniqueColorVariants = product.variants.reduce(
    (acc, current) => {
      const isDuplicate = acc.find((item) => item.color === current.color);
      if (!isDuplicate) acc.push(current);
      return acc;
    },
    [] as typeof product.variants,
  );

  return (
    <Link to={`/product/${product._id}`} style={{ textDecoration: "none" }}>
      <Card
        sx={{
          height: 480,
          display: "flex",
          flexDirection: "column",
          boxShadow: 3,
          transition: "transform 0.2s ease-in-out, box-shadow 0.2s",
          "&:hover": {
            boxShadow: 6,
            transform: "translateY(-4px)",
          },
        }}
        onMouseLeave={() => setCurrentImage(defaultImage)}
      >
        {currentImage ? (
          <CardMedia
            component="img"
            height="250"
            image={currentImage}
            alt={product.name}
            sx={{
              objectFit: "contain",
              p: 2,
              bgcolor: "#f5f5f5",
              transition: "all 0.3s ease-in-out",
            }}
          />
        ) : (
          <Box
            height={250}
            display="flex"
            alignItems="center"
            justifyContent="center"
            bgcolor="#f5f5f5"
          >
            <Typography color="text.secondary">No Image</Typography>
          </Box>
        )}

        <CardContent
          sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}
        >
          <Typography
            gutterBottom
            variant="h5"
            component="h2"
            fontWeight="bold"
            color="text.primary"
            noWrap
          >
            {product.name}
          </Typography>

          <Typography variant="body2" color="text.secondary">
            {product.category?.name || "Uncategorized"}
          </Typography>

          <Typography variant="h6" color="primary" sx={{ mt: 1 }}>
            Starting at ${product.basePrice.toFixed(2)}
          </Typography>

          <Box
            display="flex"
            flexWrap="wrap"
            gap={1}
            sx={{ mt: "auto", pt: 2, maxHeight: 70, overflow: "hidden" }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ width: "100%", mb: 0.5 }}
            >
              Available Colors:
            </Typography>
            {uniqueColorVariants.map((v) => (
              <Chip
                key={v.color}
                label={v.color}
                size="small"
                variant="outlined"
                sx={{ fontWeight: "bold" }}
                onMouseEnter={(e) => {
                  e.preventDefault();
                  if (v.image)
                    setCurrentImage(`http://localhost:5000${v.image}`);
                }}
              />
            ))}
          </Box>
        </CardContent>
      </Card>
    </Link>
  );
};

// ==========================================
// Main Home Component
// ==========================================
function Home() {
  const [products, setProducts] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    // 1. Initial Fetch
    const fetchProducts = async () => {
      try {
        const response = await axiosClient.get("/products");
        setProducts(response.data);
        setLoading(false);
      } catch (err) {
        setError("Failed to fetch products");
        setLoading(false);
      }
    };
    fetchProducts();

    // ==============================================================
    // 🔴 REAL-TIME UI UPDATES VIA SOCKET.IO
    // ==============================================================

    // নতুন প্রোডাক্ট অ্যাড হলে (যদি অ্যাকটিভ থাকে) একদম শুরুতে বসিয়ে দিবে
    const handleNewProduct = (data: any) => {
      if (data.product.isActive) {
        setProducts((prev) => [data.product, ...prev]);
      }
    };

    // প্রোডাক্ট আপডেট হলে
    const handleUpdatedProduct = (data: any) => {
      const updatedProduct = data.product;

      setProducts((prev) => {
        const productExists = prev.find((p) => p._id === updatedProduct._id);

        if (updatedProduct.isActive) {
          // যদি প্রোডাক্টটি অ্যাকটিভ হয়
          if (productExists) {
            // আগে থেকেই লিস্টে থাকলে শুধু ডাটা রিপ্লেস করবে
            return prev.map((p) =>
              p._id === updatedProduct._id ? updatedProduct : p,
            );
          } else {
            // ইনঅ্যাকটিভ থেকে অ্যাকটিভ হলে লিস্টের শুরুতে অ্যাড করে দিবে
            return [updatedProduct, ...prev];
          }
        } else {
          // যদি প্রোডাক্টটিকে ইনঅ্যাকটিভ করে দেওয়া হয়, তবে লিস্ট থেকে সরিয়ে ফেলবে
          return prev.filter((p) => p._id !== updatedProduct._id);
        }
      });
    };

    // প্রোডাক্ট ডিলিট হলে লিস্ট থেকে সরিয়ে দিবে
    const handleDeletedProduct = (deletedProductId: string) => {
      setProducts((prev) => prev.filter((p) => p._id !== deletedProductId));
    };

    // লিসেনারগুলো অ্যাকটিভ করা
    socket.on("new-product-added", handleNewProduct);
    socket.on("product-updated", handleUpdatedProduct);
    socket.on("product-deleted", handleDeletedProduct);

    // ক্লিনআপ ফাংশন (কম্পোনেন্ট আনমাউন্ট হলে লিসেনার বন্ধ করবে)
    return () => {
      socket.off("new-product-added", handleNewProduct);
      socket.off("product-updated", handleUpdatedProduct);
      socket.off("product-deleted", handleDeletedProduct);
    };
  }, []);

  if (loading)
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );

  if (error)
    return (
      <Typography color="error" align="center" mt={5}>
        {error}
      </Typography>
    );

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography
        variant="h3"
        component="h1"
        gutterBottom
        align="center"
        fontWeight="bold"
      >
        Premium Footwear
      </Typography>

      <Grid container spacing={4} alignItems="stretch">
        {products.map((product) => (
          <Grid item xs={12} sm={6} md={4} key={product._id}>
            <ProductCardComponent product={product} />
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}

export default Home;
