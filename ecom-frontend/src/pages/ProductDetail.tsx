import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import type { IProduct } from "../types/types";
import { useCart } from "../context/CartContext";
import { useNotification } from "../context/NotificationContext";
import {
  Container,
  Grid,
  Typography,
  CircularProgress,
  Box,
  Button,
  Divider,
} from "@mui/material";

function ProductDetail() {
  const { id } = useParams<{ id: string }>(); // Grab the ID from the URL
  const [product, setProduct] = useState<IProduct | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // State to track which size/color the user clicked
  const [selectedSku, setSelectedSku] = useState<string>("");
  const { addToCart, cart } = useCart();
  const { notify } = useNotification();

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await axiosClient.get(`/products/${id}`);
        setProduct(response.data);
        setLoading(false);
      } catch (err) {
        setError("Product not found");
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );
  if (error || !product)
    return (
      <Typography color="error" align="center" mt={5}>
        {error}
      </Typography>
    );

  // Find the currently selected variant object based on the SKU
  const selectedVariant = product.variants.find((v) => v.sku === selectedSku);

  // Find how many of THIS specific variant are already in the cart
  const cartItem = cart.find((item) => item.sku === selectedSku);

  // Check if the cart quantity has hit the stock limit
  const isMaxStockReached =
    cartItem && selectedVariant
      ? cartItem.quantity >= selectedVariant.stock
      : false;

  // 🔴 SMART IMAGE FALLBACK LOGIC
  let displayImage = null;

  if (selectedVariant) {
    if (selectedVariant.image) {
      // ১. যদি এই সাইজের নিজের ছবি থাকে, তবে সেটাই দেখাবে
      displayImage = selectedVariant.image;
    } else {
      // ২. নিজের ছবি না থাকলে, একই কালারের অন্য কোনো সাইজে ছবি আছে কিনা খুঁজবে
      const sameColorVariant = product.variants.find(
        (v) => v.color === selectedVariant.color && v.image,
      );
      if (sameColorVariant) {
        displayImage = sameColorVariant.image;
      }
    }
  }

  // ৩. যদি কোনো ভেরিয়েন্ট সিলেক্ট করা না থাকে (বা উপরে কোনো ছবি না পায়),
  // তবে পুরো প্রোডাক্টের মধ্যে যে ভেরিয়েন্টে প্রথম ছবি পাবে, সেটাই ডিফল্ট হিসেবে দেখাবে।
  if (!displayImage && product.variants && product.variants.length > 0) {
    const fallbackVariant = product.variants.find((v) => v.image);
    displayImage = fallbackVariant ? fallbackVariant.image : null;
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Grid container spacing={5}>
        {/* Left Column: Image */}
        <Grid item xs={12} md={6}>
          <Box
            bgcolor="#f5f5f5"
            p={4}
            borderRadius={2}
            display="flex"
            justifyContent="center"
          >
            {/* Updated Image Source Logic */}
            {displayImage ? (
              <img
                src={`http://localhost:5000${displayImage}`}
                alt={product.name}
                style={{
                  maxWidth: "100%",
                  maxHeight: "400px",
                  objectFit: "contain",
                }}
              />
            ) : (
              <Typography>No Image Available</Typography>
            )}
          </Box>
        </Grid>

        {/* Right Column: Details & Actions */}
        <Grid item xs={12} md={6}>
          <Typography
            variant="h3"
            component="h1"
            fontWeight="bold"
            gutterBottom
          >
            {product.name}
          </Typography>
          <Typography variant="h5" color="primary" gutterBottom>
            ${product.basePrice.toFixed(2)}
          </Typography>
          <Typography variant="body1" paragraph color="text.secondary">
            {product.description}
          </Typography>

          <Divider sx={{ my: 3 }} />

          <Typography variant="h6" gutterBottom>
            Select Variant (Color & Size)
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={2} mb={4}>
            {product.variants.map((variant) => {
              const isOutOfStock = variant.stock === 0;
              const isSelected = selectedSku === variant.sku;

              return (
                <Button
                  key={variant.sku}
                  variant={isSelected ? "contained" : "outlined"}
                  color={isSelected ? "primary" : "inherit"}
                  disabled={isOutOfStock}
                  onClick={() => setSelectedSku(variant.sku)}
                  sx={{ textTransform: "none" }}
                >
                  {variant.color} - {variant.size}
                  {isOutOfStock && " (Sold Out)"}
                </Button>
              );
            })}
          </Box>
          <Button
            variant="contained"
            color="success"
            size="large"
            fullWidth
            // Button disables if no size is picked, if it's out of stock, OR if the cart is full
            disabled={
              !selectedSku || selectedVariant?.stock === 0 || isMaxStockReached
            }
            onClick={() => {
              if (product && selectedVariant) {
                addToCart({
                  product: product._id,
                  name: product.name,
                  sku: selectedVariant.sku,
                  price: product.basePrice,
                  quantity: 1,
                  // 🔴 Updated: Send the specific variant's image to the cart, or the fallback image!
                  image: selectedVariant.image || displayImage || "",
                  color: selectedVariant.color,
                  size: selectedVariant.size,
                  stock: selectedVariant.stock,
                });

                // Trigger the beautiful MUI Success Snackbar!
                notify(`${product.name} added to your cart!`, "success");
              }
            }}
            sx={{ textTransform: "none", py: 1.5, fontSize: "1.1rem" }}
          >
            {/* Dynamic Button Text */}
            {!selectedSku
              ? "Select a size to continue"
              : isMaxStockReached
                ? "Max Stock Reached in Cart"
                : "Add to Cart"}
          </Button>

          {selectedVariant && (
            <Typography
              variant="caption"
              display="block"
              textAlign="center"
              mt={2}
              color="text.secondary"
            >
              {selectedVariant.stock} left in stock
            </Typography>
          )}
        </Grid>
      </Grid>
    </Container>
  );
}

export default ProductDetail;
