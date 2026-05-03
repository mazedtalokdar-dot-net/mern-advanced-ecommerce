import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Box,
  Menu,
  MenuItem,
  Divider,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import CartDrawer from "./CartDrawer"; // 🔴 আপনার তৈরি করা আলাদা ড্রয়ার কম্পোনেন্ট ইমপোর্ট করা হলো!

function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [cartOpen, setCartOpen] = useState(false); // 🔴 ড্রয়ার ওপেন/ক্লোজ করার স্টেট

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) =>
    setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleLogout = () => {
    handleMenuClose();
    logout();
    navigate("/login");
  };

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <>
      <AppBar position="sticky" sx={{ bgcolor: "#1976d2" }}>
        <Toolbar>
          <StorefrontIcon sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              flexGrow: 1,
              textDecoration: "none",
              color: "inherit",
              fontWeight: "bold",
            }}
          >
            KICKS
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Button color="inherit" component={Link} to="/">
              Products
            </Button>

            {/* 🔴 কার্ট আইকনে ক্লিক করলে শুধু স্টেট True হবে, বাকি কাজ CartDrawer করবে */}
            <IconButton color="inherit" onClick={() => setCartOpen(true)}>
              <Badge badgeContent={cartItemCount} color="error">
                <ShoppingCartIcon />
              </Badge>
            </IconButton>

            {user ? (
              <>
                <Button
                  color="inherit"
                  onClick={handleMenuOpen}
                  startIcon={<AccountCircleIcon />}
                  sx={{ textTransform: "none", fontWeight: "bold" }}
                >
                  {user.firstName} {user.isAdmin && "(Admin)"}
                </Button>
                <Menu
                  anchorEl={anchorEl}
                  open={Boolean(anchorEl)}
                  onClose={handleMenuClose}
                  anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                  transformOrigin={{ vertical: "top", horizontal: "right" }}
                >
                  <MenuItem
                    onClick={() => {
                      handleMenuClose();
                      navigate("/profile");
                    }}
                  >
                    My Profile & Dashboard
                  </MenuItem>
                  {user.isAdmin && (
                    <Box>
                      <Divider />
                      <MenuItem
                        disabled
                        sx={{
                          fontWeight: "bold",
                          color: "primary.main",
                          opacity: "1 !important",
                          fontSize: "0.85rem",
                        }}
                      >
                        ADMIN CONTROLS
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          handleMenuClose();
                          navigate("/admin/categories");
                        }}
                      >
                        Manage Categories
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          handleMenuClose();
                          navigate("/admin/add-product");
                        }}
                      >
                        ➕ Add New Product
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          handleMenuClose();
                          navigate("/admin/manage-products");
                        }}
                      >
                        ⚙️ Manage Products (Edit/Delete)
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          handleMenuClose();
                          navigate("/admin/orders");
                        }}
                      >
                        📦 Manage All Orders
                      </MenuItem>
                      <Divider />
                    </Box>
                  )}
                  <MenuItem
                    onClick={handleLogout}
                    sx={{ color: "error.main", fontWeight: "bold" }}
                  >
                    Logout
                  </MenuItem>
                </Menu>
              </>
            ) : (
              <Box>
                <Button color="inherit" component={Link} to="/login">
                  Login
                </Button>
                <Button
                  variant="contained"
                  color="secondary"
                  component={Link}
                  to="/register"
                  sx={{ ml: 1 }}
                >
                  Register
                </Button>
              </Box>
            )}
          </Box>
        </Toolbar>
      </AppBar>

      {/* 🔴 আপনার তৈরি করা CartDrawer কে এখানে বসিয়ে দেওয়া হলো */}
      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}

export default Navbar;
