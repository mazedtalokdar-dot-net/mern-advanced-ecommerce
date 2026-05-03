import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Button,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext"; // 1. Imported here

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CartDrawer = ({ isOpen, onClose }: CartDrawerProps) => {
  // 2. HOOKS GO HERE! At the very top of the function, before the return statement.
  const {
    cart,
    removeFromCart,
    increaseQuantity,
    decreaseQuantity,
    cartTotal,
  } = useCart();
  const navigate = useNavigate();
  const { user } = useAuth(); // <--- EXACTLY HERE!

  return (
    <Drawer anchor="right" open={isOpen} onClose={onClose}>
      {/* ... the rest of your UI code ... */}
      <Box
        sx={{
          width: { xs: 300, sm: 400 },
          p: 2,
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={2}
        >
          <Typography variant="h5" fontWeight="bold">
            Your Cart
          </Typography>
          <IconButton onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider />

        <List sx={{ flexGrow: 1, overflowY: "auto" }}>
          {cart.length === 0 ? (
            <Typography align="center" color="text.secondary" mt={5}>
              Your cart is empty.
            </Typography>
          ) : (
            cart.map((item) => (
              <ListItem
                key={item.sku}
                alignItems="flex-start"
                secondaryAction={
                  <IconButton
                    edge="end"
                    color="error"
                    onClick={() => removeFromCart(item.sku)}
                  >
                    <DeleteIcon />
                  </IconButton>
                }
                sx={{ borderBottom: "1px solid #eee", py: 2 }}
              >
                <ListItemAvatar>
                  <Avatar
                    variant="square"
                    src={`http://localhost:5000${item.image}`}
                    sx={{ width: 60, height: 60, mr: 2 }}
                  />
                </ListItemAvatar>

                <ListItemText
                  primary={
                    <Typography fontWeight="bold">{item.name}</Typography>
                  }
                  secondary={
                    <Box
                      component="span"
                      display="flex"
                      flexDirection="column"
                      mt={1}
                    >
                      <Typography variant="body2" color="text.secondary">
                        {item.color} - Size {item.size}
                      </Typography>

                      {/* NEW: The Quantity Controls UI */}
                      <Box display="flex" alignItems="center" mt={1}>
                        <IconButton
                          size="small"
                          onClick={() => decreaseQuantity(item.sku)}
                          disabled={item.quantity <= 1} // Disable if they can't go lower
                          sx={{
                            border: "1px solid #ccc",
                            borderRadius: 1,
                            p: 0.5,
                          }}
                        >
                          <RemoveIcon fontSize="small" />
                        </IconButton>

                        <Typography sx={{ mx: 2 }} fontWeight="bold">
                          {item.quantity}
                        </Typography>

                        <IconButton
                          size="small"
                          onClick={() => increaseQuantity(item.sku)}
                          disabled={item.quantity >= item.stock} // Disable if max stock reached
                          sx={{
                            border: "1px solid #ccc",
                            borderRadius: 1,
                            p: 0.5,
                          }}
                        >
                          <AddIcon fontSize="small" />
                        </IconButton>

                        {/* Dynamic Item Total */}
                        {/* Dynamic Item Total */}
                        <Typography
                          sx={{ ml: "auto" }}
                          fontWeight="bold"
                          color="primary"
                        >
                          ${(item.price * item.quantity).toFixed(2)}
                        </Typography>
                      </Box>
                    </Box>
                  }
                />
              </ListItem>
            ))
          )}
        </List>

        {cart.length > 0 && (
          <Box mt={2}>
            <Divider sx={{ mb: 2 }} />
            <Box display="flex" justifyContent="space-between" mb={2}>
              <Typography variant="h6">Total:</Typography>
              <Typography variant="h6" fontWeight="bold">
                ${cartTotal.toFixed(2)}
              </Typography>
            </Box>

            <Button
              variant="contained"
              color="primary"
              size="large"
              fullWidth
              onClick={() => {
                onClose(); // Close the drawer

                // Now we can just use the 'user' variable we grabbed at the top of the file!
                if (user) {
                  navigate("/checkout");
                } else {
                  navigate("/login?redirect=/checkout");
                }
              }}
            >
              Proceed to Checkout
            </Button>
          </Box>
        )}
      </Box>
    </Drawer>
  );
};

export default CartDrawer;
