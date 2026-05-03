import { useState, useEffect } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Select,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Divider,
  Grid,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { socket } from "../socket"; // 🔴 Socket.io ইমপোর্ট

// Updated Interface
interface IAdminOrder {
  _id: string;
  user: { firstName: string; lastName: string; email: string } | null;
  createdAt: string;
  totalPrice: number;
  status: string;
  isRestocked: boolean;
  orderItems: any[];
  shippingAddress: any;
  statusHistory: { status: string; changedAt: string }[]; // The history timeline
}

const STATUS_OPTIONS = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function Admin() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [allOrders, setAllOrders] = useState<IAdminOrder[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [selectedOrder, setSelectedOrder] = useState<IAdminOrder | null>(null);

  const fetchAllOrders = async () => {
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      const response = await axiosClient.get("/orders", config);
      setAllOrders(response.data);
    } catch (error: any) {
      notify("Failed to load admin data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && !user.isAdmin) {
      navigate("/");
      return;
    }
    if (user && user.isAdmin) {
      fetchAllOrders();
    }
  }, [user, navigate]);

  // 🔴 REAL-TIME SOCKET LISTENER FOR ADMIN
  useEffect(() => {
    if (!user || !user.isAdmin) return;

    // ১. নতুন অর্ডার আসলে টেবিলের একদম উপরে যোগ করে দিবে
    const handleNewOrder = (data: any) => {
      setAllOrders((prevOrders) => [data.order, ...prevOrders]);
      notify("🚨 New order received just now!", "success");
    };

    // ২. 🔴 অন্য কোনো অ্যাডমিন স্ট্যাটাস চেঞ্জ করলে রিয়েল-টাইমে নিজের টেবিল আপডেট করা
    const handleAdminOrderUpdate = (data: any) => {
      const updatedOrder = data.order;

      setAllOrders((prevOrders) => {
        const newOrders = prevOrders.map((order) =>
          String(order._id) === String(updatedOrder._id) ? updatedOrder : order,
        );
        return [...newOrders]; // 🔴 Spread operator to force React re-render
      });

      setSelectedOrder((prevSelected) => {
        if (
          prevSelected &&
          String(prevSelected._id) === String(updatedOrder._id)
        ) {
          return { ...updatedOrder }; // 🔴 Spread operator to force React re-render
        }
        return prevSelected;
      });
    };

    // সকেট ইভেন্ট লিসেন করা শুরু
    socket.on("new-order-placed", handleNewOrder);
    socket.on("admin-order-updated", handleAdminOrderUpdate);

    // ক্লিনআপ (কম্পোনেন্ট আনমাউন্ট হলে লিসেনার রিমুভ করবে)
    return () => {
      socket.off("new-order-placed", handleNewOrder);
      socket.off("admin-order-updated", handleAdminOrderUpdate);
    };
  }, [user]); // 🔴 notify সরানো হয়েছে যাতে বারবার লিসেনার রি-বাইন্ড না হয়

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };

      const response = await axiosClient.put(
        `/orders/${orderId}/status`,
        { status: newStatus },
        config,
      );

      notify(`Order status updated to ${newStatus}`, "success");

      // Update the main table state manually to avoid full refetch
      setAllOrders((prev) => {
        const newOrders = prev.map((order) =>
          order._id === orderId ? response.data : order,
        );
        return [...newOrders]; // 🔴 Force re-render
      });

      // If the modal is currently open for THIS order, update the modal immediately!
      if (selectedOrder && selectedOrder._id === orderId) {
        setSelectedOrder({ ...response.data }); // 🔴 Force re-render
      }
    } catch (error: any) {
      notify(
        error.response?.data?.message || "Failed to update status",
        "error",
      );
    }
  };

  const handleRestock = async (orderId: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      await axiosClient.put(`/orders/${orderId}/restock`, {}, config);
      notify("Inventory successfully restocked!", "success");
      fetchAllOrders();
    } catch (error: any) {
      notify(error.response?.data?.message || "Failed to restock", "error");
    }
  };

  if (!user || !user.isAdmin) return null;

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography variant="h3" gutterBottom fontWeight="bold" color="primary">
        Admin Control Panel
      </Typography>

      <Paper elevation={3} sx={{ p: 4, mt: 4 }}>
        <Typography variant="h5" gutterBottom fontWeight="bold">
          Order Management
        </Typography>

        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : allOrders.length === 0 ? (
          <Typography textAlign="center" p={3}>
            No orders have been placed yet.
          </Typography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: "#1976d2" }}>
                <TableRow>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Order ID
                  </TableCell>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Customer
                  </TableCell>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Date
                  </TableCell>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Total
                  </TableCell>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Status
                  </TableCell>
                  <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allOrders.map((order) => (
                  <TableRow
                    key={order._id}
                    hover
                    onClick={() => setSelectedOrder(order)}
                    sx={{ cursor: "pointer" }}
                  >
                    <TableCell sx={{ fontFamily: "monospace" }}>
                      ...{order._id.slice(-6)}
                    </TableCell>
                    <TableCell>
                      {order.user
                        ? `${order.user.firstName} ${order.user.lastName}`
                        : "Deleted User"}
                    </TableCell>
                    <TableCell>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>${order.totalPrice.toFixed(2)}</TableCell>

                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Select
                        value={order.status || "Pending"}
                        onChange={(e) =>
                          handleStatusChange(order._id, e.target.value)
                        }
                        size="small"
                        disabled={order.isRestocked}
                        sx={{
                          minWidth: 120,
                          bgcolor: order.isRestocked
                            ? "#f5f5f5"
                            : order.status === "Cancelled"
                              ? "#ffebee"
                              : order.status === "Delivered"
                                ? "#e8f5e9"
                                : "white",
                        }}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <MenuItem key={status} value={status}>
                            {status}
                          </MenuItem>
                        ))}
                      </Select>
                    </TableCell>

                    <TableCell onClick={(e) => e.stopPropagation()}>
                      {order.status === "Cancelled" && !order.isRestocked && (
                        <Button
                          variant="contained"
                          color="warning"
                          size="small"
                          onClick={() => handleRestock(order._id)}
                        >
                          Restock Items
                        </Button>
                      )}
                      {order.isRestocked && (
                        <Typography
                          variant="body2"
                          color="success.main"
                          fontWeight="bold"
                        >
                          Restocked ✅
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Order Details Dialog / Modal */}
      <Dialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        maxWidth="md"
        fullWidth
      >
        {selectedOrder && (
          <>
            <DialogTitle>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
              >
                <Typography variant="h6" fontWeight="bold">
                  Order Details: ...{selectedOrder._id.slice(-6)}
                </Typography>
                <IconButton onClick={() => setSelectedOrder(null)}>
                  <CloseIcon />
                </IconButton>
              </Box>
            </DialogTitle>
            <Divider />
            <DialogContent>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    Customer Info
                  </Typography>
                  <Typography>
                    Name:{" "}
                    {selectedOrder.user
                      ? `${selectedOrder.user.firstName} ${selectedOrder.user.lastName}`
                      : "N/A"}
                  </Typography>
                  <Typography>Email: {selectedOrder.user?.email}</Typography>
                  <Typography>
                    Ordered On:{" "}
                    {new Date(selectedOrder.createdAt).toLocaleString()}
                  </Typography>

                  <Typography variant="subtitle1" fontWeight="bold" mt={2}>
                    Shipping Address
                  </Typography>
                  <Typography>
                    {selectedOrder.shippingAddress?.street},{" "}
                    {selectedOrder.shippingAddress?.city}
                  </Typography>
                  <Typography>
                    {selectedOrder.shippingAddress?.postalCode},{" "}
                    {selectedOrder.shippingAddress?.country}
                  </Typography>
                  <Typography
                    fontWeight="bold"
                    sx={{ mt: 0.5, color: "primary.main" }}
                  >
                    Phone: {selectedOrder.shippingAddress?.phone || "N/A"}
                  </Typography>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    Order Items
                  </Typography>
                  {selectedOrder.orderItems?.map((item, index) => (
                    <Box
                      key={index}
                      display="flex"
                      justifyContent="space-between"
                      mb={1}
                      bgcolor="#f5f5f5"
                      p={1}
                      borderRadius={1}
                    >
                      <Typography>
                        {item.name} (x{item.quantity})
                      </Typography>
                      <Typography fontWeight="bold">
                        ${(item.price * item.quantity).toFixed(2)}
                      </Typography>
                    </Box>
                  ))}
                  <Divider sx={{ my: 1 }} />
                  <Box display="flex" justifyContent="space-between">
                    <Typography fontWeight="bold">Total Price:</Typography>
                    <Typography fontWeight="bold" color="primary">
                      ${selectedOrder.totalPrice?.toFixed(2)}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle1" fontWeight="bold" mb={1}>
                    Status Timeline (History)
                  </Typography>
                  {selectedOrder.statusHistory &&
                  selectedOrder.statusHistory.length > 0 ? (
                    selectedOrder.statusHistory.map((history, i) => (
                      <Box
                        key={i}
                        display="flex"
                        gap={2}
                        alignItems="center"
                        mb={1}
                      >
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          width="160px"
                        >
                          {new Date(history.changedAt).toLocaleString()}
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight="bold"
                          color={
                            history.status === "Cancelled" ? "error" : "primary"
                          }
                        >
                          ➤ Marked as {history.status}
                        </Typography>
                      </Box>
                    ))
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      No status history available for this old order.
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Container>
  );
}

export default Admin;
