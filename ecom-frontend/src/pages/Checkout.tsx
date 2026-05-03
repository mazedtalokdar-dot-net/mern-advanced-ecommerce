import { useState, useEffect } from "react";
import {
  Container,
  Grid,
  Typography,
  TextField,
  Button,
  Box,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";

function Checkout() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  // Route Guard: লগইন না থাকলে লগইন পেজে পাঠাবে
  useEffect(() => {
    if (!user) {
      notify("Please login or register to proceed to checkout!", "warning");
      navigate("/login", { state: { from: location.pathname } });
    }
  }, [user, navigate, notify, location]);

  const [shippingAddress, setShippingAddress] = useState({
    street: "",
    city: "",
    postalCode: "",
    country: "",
    phone: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress((prev) => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) {
      notify("Your cart is empty!", "error");
      return;
    }

    try {
      const orderData = {
        orderItems: cart,
        shippingAddress,
        totalPrice: cartTotal,
      };

      const config = {
        headers: {
          Authorization: `Bearer ${user?.token}`,
        },
      };

      // ব্যাকএন্ডে রিকোয়েস্ট পাঠানো
      const response = await axiosClient.post("/orders", orderData, config);
      const newOrderId = response.data._id; // 🔴 নতুন অর্ডারের আইডি নিলাম

      notify("Order placed successfully!", "success");
      clearCart();

      // 🔴 কাস্টমারকে সরাসরি রিসিট পেজে রিডাইরেক্ট করে দেওয়া হলো
      navigate(`/order-receipt/${newOrderId}`);
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Failed to place order";
      notify(errorMessage, "error");
    }
  };

  if (!user) return null;

  if (cart.length === 0) {
    return (
      <Container maxWidth="md" sx={{ mt: 10, textAlign: "center" }}>
        <Typography variant="h4" gutterBottom>
          Your Cart is Empty
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Add some premium footwear to your cart before checking out!
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography
        variant="h3"
        component="h1"
        gutterBottom
        fontWeight="bold"
        align="center"
      >
        Checkout
      </Typography>

      <Grid container spacing={4}>
        {/* Left Column: Shipping Form */}
        <Grid item xs={12} md={7}>
          <Paper elevation={3} sx={{ p: 4 }}>
            <Typography variant="h5" gutterBottom fontWeight="bold">
              Shipping Address
            </Typography>
            <form onSubmit={handlePlaceOrder}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    required
                    label="Street Address"
                    name="street"
                    value={shippingAddress.street}
                    onChange={handleInputChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    label="City"
                    name="city"
                    value={shippingAddress.city}
                    onChange={handleInputChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    label="Postal Code"
                    name="postalCode"
                    value={shippingAddress.postalCode}
                    onChange={handleInputChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    label="Country"
                    name="country"
                    value={shippingAddress.country}
                    onChange={handleInputChange}
                  />
                </Grid>
                {/* Phone Number Field */}
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    required
                    type="tel"
                    label="Phone Number"
                    name="phone"
                    value={shippingAddress.phone}
                    onChange={handleInputChange}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    size="large"
                    fullWidth
                    sx={{ mt: 2, py: 1.5, fontSize: "1.1rem" }}
                  >
                    Place Order (${cartTotal.toFixed(2)})
                  </Button>
                </Grid>
              </Grid>
            </form>
          </Paper>
        </Grid>

        {/* Right Column: Order Summary */}
        <Grid item xs={12} md={5}>
          <Paper elevation={3} sx={{ p: 4, bgcolor: "#fafafa" }}>
            <Typography variant="h5" gutterBottom fontWeight="bold">
              Order Summary
            </Typography>
            <Divider sx={{ mb: 2 }} />

            <List disablePadding>
              {cart.map((item) => (
                <ListItem key={item.sku} sx={{ py: 1, px: 0 }}>
                  <ListItemText
                    primary={`${item.name} (x${item.quantity})`}
                    secondary={`Size: ${item.size || "N/A"}`}
                  />
                  <Typography variant="body2" fontWeight="bold">
                    ${(item.price * item.quantity).toFixed(2)}
                  </Typography>
                </ListItem>
              ))}
            </List>

            <Divider sx={{ my: 2 }} />
            <Box display="flex" justifyContent="space-between">
              <Typography variant="h6">Total</Typography>
              <Typography variant="h6" fontWeight="bold" color="primary">
                ${cartTotal.toFixed(2)}
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}

export default Checkout;
