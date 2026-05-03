import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Divider,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import CloseIcon from "@mui/icons-material/Close";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ReceiptIcon from "@mui/icons-material/Receipt";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";
import { socket } from "../socket";

interface IOrder {
  _id: string;
  createdAt: string;
  totalPrice: number;
  isPaid: boolean;
  status: string;
  shippingAddress: {
    street: string;
    city: string;
    postalCode: string;
    country: string;
    phone?: string;
  };
  orderItems: any[];
  statusHistory: { status: string; changedAt: string }[];
}

function Profile() {
  const { user } = useAuth();
  const { notify } = useNotification();

  const [orders, setOrders] = useState<IOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Modal States
  const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch Orders
  const fetchMyOrders = async () => {
    setLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      const response = await axiosClient.get("/orders/myorders", config);
      setOrders(response.data);
    } catch (error: any) {
      notify("Failed to load order history", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;

    fetchMyOrders();

    // 🔴 REAL-TIME MAGIC: Socket.io Listener
    const handleOrderStatusUpdate = (data: any) => {
      const updatedOrder = data.order;

      notify(
        data.message || `Your order is now ${updatedOrder.status}`,
        "info",
      );

      setOrders((prevOrders) => {
        const newOrders = prevOrders.map((order) =>
          String(order._id) === String(updatedOrder._id) ? updatedOrder : order,
        );
        return [...newOrders];
      });

      setSelectedOrder((prevSelected) => {
        if (
          prevSelected &&
          String(prevSelected._id) === String(updatedOrder._id)
        ) {
          return { ...updatedOrder };
        }
        return prevSelected;
      });
    };

    socket.on("order-status-updated", handleOrderStatusUpdate);

    return () => {
      socket.off("order-status-updated", handleOrderStatusUpdate);
    };
  }, [user]);

  // Modal Handlers
  const handleOpenModal = (order: IOrder) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedOrder(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Delivered":
        return "success";
      case "Shipped":
        return "info";
      case "Processing":
        return "warning";
      case "Cancelled":
        return "error";
      default:
        return "default";
    }
  };

  if (!user) return null;

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography variant="h3" gutterBottom fontWeight="bold">
        My Dashboard
      </Typography>

      <Grid container spacing={4}>
        <Grid item xs={12} md={4}>
          <Paper
            elevation={3}
            sx={{
              p: 4,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Avatar
              sx={{ width: 100, height: 100, bgcolor: "primary.main", mb: 2 }}
            >
              <PersonIcon sx={{ fontSize: 60 }} />
            </Avatar>
            <Typography variant="h5" fontWeight="bold">
              {user.firstName} {user.lastName}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              {user.email}
            </Typography>
            <Chip
              label={user.isAdmin ? "Administrator" : "Customer"}
              color={user.isAdmin ? "secondary" : "default"}
              variant="outlined"
            />
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ p: 4 }}>
            <Typography variant="h5" gutterBottom fontWeight="bold">
              Recent Orders
            </Typography>

            {loading ? (
              <Box display="flex" justifyContent="center" p={4}>
                <CircularProgress />
              </Box>
            ) : orders.length === 0 ? (
              <Box p={3} textAlign="center" bgcolor="#f5f5f5" borderRadius={2}>
                <Typography variant="body1" color="text.secondary">
                  You haven't placed any orders yet. Time to start shopping!
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead sx={{ bgcolor: "#f5f5f5" }}>
                    <TableRow>
                      <TableCell>
                        <strong>Order ID</strong>
                      </TableCell>
                      <TableCell>
                        <strong>Date</strong>
                      </TableCell>
                      <TableCell>
                        <strong>Total</strong>
                      </TableCell>
                      <TableCell>
                        <strong>Status</strong>
                      </TableCell>
                      <TableCell align="center">
                        <strong>Actions</strong>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order._id} hover>
                        <TableCell sx={{ fontFamily: "monospace" }}>
                          ...{order._id.slice(-6)}
                        </TableCell>
                        <TableCell>
                          {new Date(order.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>${order.totalPrice.toFixed(2)}</TableCell>
                        <TableCell>
                          <Chip
                            label={order.status}
                            color={getStatusColor(order.status) as any}
                            size="small"
                            sx={{ fontWeight: "bold" }}
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<VisibilityIcon />}
                            onClick={() => handleOpenModal(order)}
                          >
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid>
      </Grid>

      <Dialog
        open={isModalOpen}
        onClose={handleCloseModal}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h6" fontWeight="bold">
            Order Details: ...
            {selectedOrder?._id.substring(selectedOrder?._id.length - 6)}
          </Typography>

          <Box display="flex" gap={1}>
            {selectedOrder && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ReceiptIcon />}
                // 🔴 MAGIC FIX: সঠিক ভেরিয়েবল (selectedOrder._id) দিয়ে রিসিট পেজে পাঠানো হলো
                onClick={() => navigate(`/order-receipt/${selectedOrder._id}`)}
              >
                View Receipt
              </Button>
            )}
            <IconButton onClick={handleCloseModal} sx={{ ml: 1 }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {selectedOrder && (
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" fontWeight="bold">
                  Shipping Address
                </Typography>
                <Typography variant="body2">
                  {selectedOrder.shippingAddress.street}
                </Typography>
                <Typography variant="body2">
                  {selectedOrder.shippingAddress.city},{" "}
                  {selectedOrder.shippingAddress.country}
                </Typography>
                <Typography variant="body2">
                  Postal Code: {selectedOrder.shippingAddress.postalCode}
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight="bold"
                  sx={{ mt: 0.5, color: "primary.main" }}
                >
                  Phone: {selectedOrder.shippingAddress.phone || "N/A"}
                </Typography>
              </Grid>

              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1" fontWeight="bold">
                  Order Items
                </Typography>
                {selectedOrder.orderItems.map((item: any) => (
                  <Typography key={item._id} variant="body2">
                    • {item.name} (x{item.quantity}) - ${item.price}
                  </Typography>
                ))}
                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                  sx={{ mt: 1, color: "primary.main" }}
                >
                  Total: ${selectedOrder.totalPrice.toFixed(2)}
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Status Timeline (History)
                </Typography>
                {selectedOrder.statusHistory &&
                selectedOrder.statusHistory.length > 0 ? (
                  <Box sx={{ pl: 2, borderLeft: "3px solid #1976d2" }}>
                    {selectedOrder.statusHistory.map(
                      (history: any, index: number) => (
                        <Box key={index} sx={{ mb: 2, position: "relative" }}>
                          <Box
                            sx={{
                              position: "absolute",
                              left: "-23px",
                              top: "4px",
                              width: "12px",
                              height: "12px",
                              borderRadius: "50%",
                              bgcolor: "#1976d2",
                            }}
                          />
                          <Typography
                            variant="body2"
                            fontWeight="bold"
                            color="primary"
                          >
                            {history.status}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(history.changedAt).toLocaleString()}
                          </Typography>
                        </Box>
                      ),
                    )}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    No status history available for this order.
                  </Typography>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
}

export default Profile;
