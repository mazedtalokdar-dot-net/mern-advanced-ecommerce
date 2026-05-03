import { useState, useEffect, useCallback } from "react";
import {
  Container,
  Typography,
  Paper,
  TextField,
  Button,
  Box,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  CircularProgress,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";

interface ICategory {
  _id: string;
  name: string;
  slug: string;
  parentCategory?: { _id: string; name: string; slug: string } | null;
}

function ManageCategories() {
  const { user } = useAuth();
  const { notify } = useNotification();

  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Add Category States
  const [name, setName] = useState("");
  const [parentCatId, setParentCatId] = useState("");

  // Edit Category States
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState<ICategory | null>(
    null,
  );
  const [editName, setEditName] = useState("");

  // Sub-category View States
  const [subCatDialogOpen, setSubCatDialogOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<ICategory | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await axiosClient.get("/categories");
      setCategories(response.data);
    } catch (error) {
      notify("Failed to load categories", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // 🔴 নতুন ক্যাটাগরি বা সাব-ক্যাটাগরি অ্যাড করা
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return notify("Category name is required", "warning");

    setActionLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      const payload = {
        name,
        parentCategory: parentCatId || null,
      };

      await axiosClient.post("/categories", payload, config);

      notify("Category added successfully!", "success");
      setName("");
      setParentCatId("");
      fetchCategories(); // নতুন ডাটা ফেচ করছি যাতে parent পপুলেট হয়ে আসে
    } catch (error: any) {
      notify(
        error.response?.data?.message || "Failed to add category",
        "error",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // 🔴 এডিট ডায়ালগ ওপেন করা
  const handleOpenEdit = (category: ICategory) => {
    setCurrentCategory(category);
    setEditName(category.name);
    setEditDialogOpen(true);
  };

  // 🔴 ক্যাটাগরি আপডেট করা
  const handleUpdateCategory = async () => {
    if (!editName.trim() || !currentCategory) return;

    setActionLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      await axiosClient.put(
        `/categories/${currentCategory._id}`,
        { name: editName },
        config,
      );

      notify("Category updated successfully!", "success");
      fetchCategories();
      setEditDialogOpen(false);
    } catch (error: any) {
      notify(error.response?.data?.message || "Update failed", "error");
    } finally {
      setActionLoading(false);
    }
  };

  // 🔴 ক্যাটাগরি ডিলিট করা
  const handleDelete = async (id: string, catName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${catName}"?`))
      return;

    try {
      const config = { headers: { Authorization: `Bearer ${user?.token}` } };
      await axiosClient.delete(`/categories/${id}`, config);

      notify("Category deleted successfully!", "success");
      setCategories((prev) => prev.filter((cat) => cat._id !== id));
    } catch (error: any) {
      notify(error.response?.data?.message || "Delete failed", "error");
    }
  };

  // 🔴 সাব-ক্যাটাগরি দেখার ডায়ালগ ওপেন করা
  const handleViewSubCategories = (category: ICategory) => {
    setSelectedParent(category);
    setSubCatDialogOpen(true);
  };

  // নির্বাচিত প্যারেন্টের আন্ডারে থাকা সাব-ক্যাটাগরি ফিল্টার করা
  const getSubCategories = (parentId: string) => {
    return categories.filter((cat) => cat.parentCategory?._id === parentId);
  };

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={10}>
        <CircularProgress />
      </Box>
    );

  // শুধু মেইন ক্যাটাগরিগুলো (যাদের প্যারেন্ট নেই) অপশনে দেখানোর জন্য
  const rootCategories = categories.filter((cat) => !cat.parentCategory);

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Typography
        variant="h4"
        fontWeight="bold"
        gutterBottom
        color="primary"
        sx={{ mb: 4 }}
      >
        📁 Category Management
      </Typography>

      <Grid container spacing={4}>
        {/* ========================================= */}
        {/* TOP SECTION: Add Category Form (Horizontal) */}
        {/* ========================================= */}
        <Grid item xs={12}>
          <Paper elevation={3} sx={{ p: 3, borderRadius: 2 }}>
            <Typography
              variant="h6"
              fontWeight="bold"
              gutterBottom
              display="flex"
              alignItems="center"
              gap={1}
            >
              <AddCircleIcon color="primary" /> Create New Category
            </Typography>
            <Divider sx={{ mb: 3 }} />

            <form onSubmit={handleAddCategory}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={5}>
                  <TextField
                    fullWidth
                    label="Category Name"
                    placeholder="e.g. Leather Shoes, Formal, Casual"
                    variant="outlined"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Parent Category (Optional)</InputLabel>
                    <Select
                      value={parentCatId}
                      label="Parent Category (Optional)"
                      onChange={(e) => setParentCatId(e.target.value)}
                    >
                      <MenuItem value="">
                        <em>None (Make it a Root Category)</em>
                      </MenuItem>
                      {rootCategories.map((cat) => (
                        <MenuItem key={cat._id} value={cat._id}>
                          {cat.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    disabled={actionLoading}
                    sx={{ py: 1.8, fontSize: "1rem" }}
                  >
                    {actionLoading ? "Processing..." : "Save Category"}
                  </Button>
                </Grid>
              </Grid>
            </form>
          </Paper>
        </Grid>

        {/* ========================================= */}
        {/* BOTTOM SECTION: Full Width Category Table */}
        {/* ========================================= */}
        <Grid item xs={12}>
          <TableContainer
            component={Paper}
            elevation={3}
            sx={{ borderRadius: 2 }}
          >
            <Table>
              <TableHead sx={{ bgcolor: "#f8f9fa" }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: "bold" }}>
                    Category Name
                  </TableCell>
                  <TableCell sx={{ fontWeight: "bold" }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: "bold" }}>Slug / URL</TableCell>
                  <TableCell sx={{ fontWeight: "bold" }} align="right">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      align="center"
                      sx={{ py: 5, color: "text.secondary" }}
                    >
                      No categories found. Create one above!
                    </TableCell>
                  </TableRow>
                ) : (
                  // শুধু মেইন ক্যাটাগরিগুলো টেবিলে দেখাবো (সাব-ক্যাটাগরিগুলো পপ-আপে থাকবে)
                  rootCategories.map((category) => {
                    const subCatCount = getSubCategories(category._id).length;

                    return (
                      <TableRow key={category._id} hover>
                        <TableCell
                          sx={{ fontWeight: "bold", fontSize: "1.05rem" }}
                        >
                          {category.name}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label="Root Category"
                            color="success"
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell
                          sx={{ fontStyle: "italic", color: "text.secondary" }}
                        >
                          /{category.slug}
                        </TableCell>
                        <TableCell align="right">
                          {/* View Sub-categories Button */}
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AccountTreeIcon />}
                            onClick={() => handleViewSubCategories(category)}
                            sx={{ mr: 2, textTransform: "none" }}
                          >
                            Sub-categories ({subCatCount})
                          </Button>

                          <Tooltip title="Edit Category">
                            <IconButton
                              color="primary"
                              onClick={() => handleOpenEdit(category)}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete Category">
                            <IconButton
                              color="error"
                              onClick={() =>
                                handleDelete(category._id, category.name)
                              }
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>
      </Grid>

      {/* ========================================= */}
      {/* MODAL 1: EDIT CATEGORY */}
      {/* ========================================= */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle sx={{ fontWeight: "bold" }}>Update Category</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <TextField
              fullWidth
              label="Category Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              autoFocus
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setEditDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleUpdateCategory}
            variant="contained"
            disabled={actionLoading}
          >
            {actionLoading ? "Updating..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========================================= */}
      {/* MODAL 2: VIEW SUB-CATEGORIES */}
      {/* ========================================= */}
      <Dialog
        open={subCatDialogOpen}
        onClose={() => setSubCatDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: "bold", bgcolor: "#f8f9fa" }}>
          Sub-categories of "{selectedParent?.name}"
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {selectedParent && getSubCategories(selectedParent._id).length > 0 ? (
            <Table>
              <TableBody>
                {getSubCategories(selectedParent._id).map((subCat) => (
                  <TableRow key={subCat._id} hover>
                    <TableCell sx={{ fontWeight: "medium", pl: 3 }}>
                      {subCat.name}
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary" }}>
                      /{subCat.slug}
                    </TableCell>
                    <TableCell align="right" sx={{ pr: 3 }}>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenEdit(subCat)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDelete(subCat._id, subCat.name)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Box p={4} textAlign="center" color="text.secondary">
              <Typography variant="body1">No sub-categories found.</Typography>
              <Typography variant="body2">
                You can add one from the top form by selecting "
                {selectedParent?.name}" as the Parent Category.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setSubCatDialogOpen(false)}
            variant="contained"
            color="primary"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default ManageCategories;
