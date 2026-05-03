import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Box,
  CircularProgress,
  Button,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";
import { socket } from "../socket";

function ManageProducts() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axiosClient.get("/products?all=true");
        setProducts(response.data);
      } catch (error) {
        notify("Failed to load products", "error");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();

    // Socket Listener for Real-time Deletion
    socket.on("product-deleted", (deletedId) => {
      setProducts((prev) => prev.filter((p) => p._id !== deletedId));
    });

    return () => {
      socket.off("product-deleted");
    };
  }, [notify]);

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      await axiosClient.delete(`/products/${id}`, config);
      notify(`${name} deleted successfully!`, "success");
      // UI update will be handled by socket
    } catch (error) {
      notify("Failed to delete product", "error");
    }
  };

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom color="primary">
        Manage Products
      </Typography>

      <TableContainer component={Paper} elevation={3}>
        <Table>
          <TableHead sx={{ bgcolor: "#f5f5f5" }}>
            <TableRow>
              <TableCell fontWeight="bold">Image</TableCell>
              <TableCell fontWeight="bold">Product Name</TableCell>
              <TableCell fontWeight="bold">Category</TableCell>
              <TableCell fontWeight="bold">Base Price</TableCell>
              <TableCell fontWeight="bold" align="center">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((product) => {
              const displayImage = product.variants?.[0]?.image;
              return (
                <TableRow key={product._id} hover>
                  <TableCell>
                    {displayImage ? (
                      <img
                        src={`http://localhost:5000${displayImage}`}
                        alt="product"
                        style={{ width: 50, height: 50, objectFit: "contain" }}
                      />
                    ) : (
                      "No Image"
                    )}
                  </TableCell>
                  <TableCell fontWeight="bold">{product.name}</TableCell>
                  <TableCell>{product.category?.name || "N/A"}</TableCell>
                  <TableCell>${product.basePrice.toFixed(2)}</TableCell>
                  <TableCell align="center">
                    {/* Edit button functionality can be added later */}
                    <IconButton
                      color="primary"
                      onClick={() =>
                        navigate(`/admin/edit-product/${product._id}`)
                      }
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      color="error"
                      onClick={() => handleDelete(product._id, product.name)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
}

export default ManageProducts;
