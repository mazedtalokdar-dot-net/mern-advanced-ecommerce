import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Paper,
  Typography,
  Box,
  Divider,
  Button,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

function OrderReceipt() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user?.token}` } };
        const response = await axiosClient.get(`/orders/${id}`, config);
        setOrder(response.data);
      } catch (error) {
        console.error("Error fetching order", error);
      } finally {
        setLoading(false);
      }
    };
    if (user && id) fetchOrder();
  }, [id, user]);

  const generatePDF = () => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(22).setTextColor(25, 118, 210).text("KICKS", 14, 20);
    doc
      .setFontSize(10)
      .setTextColor(100)
      .text("Premium Footwear Store", 14, 26)
      .text("Official Receipt", 14, 32);

    // Right Side Info (Order ID, Date, Payment Type)
    doc
      .setFontSize(11)
      .setTextColor(0)
      .text(`Order ID: #${order._id.slice(-6)}`, 130, 20);
    doc.text(
      `Date: ${new Date(order.createdAt).toLocaleDateString()}`,
      130,
      26,
    );

    // 🔴 MAGIC: PDF এর ডানপাশের উপরের অংশে Payment Type যুক্ত করা হলো
    doc.setFont("helvetica", "bold").setTextColor(25, 118, 210);
    doc.text(`Payment: Cash on Delivery`, 130, 32);
    doc.setFont("helvetica", "normal").setTextColor(0);

    // Line Divider
    doc.setLineWidth(0.5).line(14, 38, 196, 38);

    // Shipping & Customer Details
    doc
      .setFontSize(12)
      .setFont("helvetica", "bold")
      .text("Shipping Details:", 14, 48);
    doc
      .setFont("helvetica", "normal")
      .setFontSize(11)
      .text(`${user?.firstName} ${user?.lastName}`, 14, 55)
      .text(`Phone: ${order.shippingAddress.phone}`, 14, 61)
      .text(
        `${order.shippingAddress.street}, ${order.shippingAddress.city}`,
        14,
        67,
      );

    // Table
    const rows = order.orderItems.map((item: any, i: number) => [
      i + 1,
      item.name,
      item.quantity,
      `$${item.price}`,
      `$${(item.price * item.quantity).toFixed(2)}`,
    ]);

    autoTable(doc, {
      startY: 80,
      head: [["Sl.", "Item", "Qty", "Price", "Total"]],
      body: rows,
      headStyles: { fillColor: [25, 118, 210] },
    });

    // Footer Total
    const finalY = (doc as any).lastAutoTable.finalY;
    doc
      .setFontSize(13)
      .setFont("helvetica", "bold")
      .text(`Total Paid: $${order.totalPrice.toFixed(2)}`, 140, finalY + 15);

    doc.save(`KICKS_Receipt_${order._id.slice(-6)}.pdf`);
  };

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );
  if (!order)
    return (
      <Typography align="center" mt={5}>
        Order not found!
      </Typography>
    );

  return (
    <Container maxWidth="md" sx={{ mt: 5, mb: 5 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/profile")}
        sx={{ mb: 3 }}
      >
        Back to Dashboard
      </Button>

      <Paper elevation={4} sx={{ p: { xs: 3, md: 6 }, borderRadius: 3 }}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={4}
        >
          <Box>
            <Typography variant="h4" color="primary" fontWeight="bold">
              KICKS
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Order Confirmation & Receipt
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            onClick={generatePDF}
          >
            Download PDF
          </Button>
        </Box>

        <Divider sx={{ mb: 4 }} />

        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 4 }}>
          {/* বাম পাশ: Customer Info */}
          <Box>
            <Typography variant="h6" fontWeight="bold">
              Customer Info
            </Typography>
            <Typography>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography>{user?.email}</Typography>
            <Typography>Phone: {order.shippingAddress.phone}</Typography>

            {/* 🔴 MAGIC: UI তে Payment Method যুক্ত করা হলো */}
            <Typography sx={{ mt: 1 }} fontWeight="bold" color="primary">
              Payment: Cash on Delivery (COD)
            </Typography>
          </Box>

          {/* ডান পাশ: Shipping Address */}
          <Box>
            <Typography variant="h6" fontWeight="bold">
              Shipping Address
            </Typography>
            <Typography>{order.shippingAddress.street}</Typography>
            <Typography>
              {order.shippingAddress.city}, {order.shippingAddress.postalCode}
            </Typography>
            <Typography>{order.shippingAddress.country}</Typography>
          </Box>
        </Box>

        <TableContainer sx={{ mb: 4 }}>
          <Table>
            <TableHead sx={{ bgcolor: "#f5f5f5" }}>
              <TableRow>
                <TableCell>
                  <strong>Product</strong>
                </TableCell>
                <TableCell align="center">
                  <strong>Qty</strong>
                </TableCell>
                <TableCell align="right">
                  <strong>Price</strong>
                </TableCell>
                <TableCell align="right">
                  <strong>Total</strong>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {order.orderItems.map((item: any, i: number) => (
                <TableRow key={i}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell align="center">{item.quantity}</TableCell>
                  <TableCell align="right">${item.price}</TableCell>
                  <TableCell align="right">
                    ${(item.price * item.quantity).toFixed(2)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell colSpan={3} align="right">
                  <Typography fontWeight="bold">Grand Total</Typography>
                </TableCell>
                <TableCell align="right">
                  <Typography fontWeight="bold" color="primary">
                    ${order.totalPrice.toFixed(2)}
                  </Typography>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>

        <Box bgcolor="#e3f2fd" p={2} borderRadius={2} textAlign="center">
          <Typography variant="body1" fontWeight="bold" color="primary">
            🎉 Thank you for your order! Your footwear will be on its way soon.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default OrderReceipt;
