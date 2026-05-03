import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  IconButton,
  Divider,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  CircularProgress,
  Switch,
  FormControlLabel, // 🔴 Switch ইমপোর্ট করা হলো
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";

interface IVariantUI {
  colorOption: string;
  customColor: string;
  size: string;
  stock: number;
  file: File | null;
  existingImage?: string;
}

function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [isActive, setIsActive] = useState(true); // 🔴 isActive স্টেট

  const [categories, setCategories] = useState<{ _id: string; name: string }[]>(
    [],
  );
  const [variants, setVariants] = useState<IVariantUI[]>([]);

  const colorOptions = ["Black", "Chocolate", "Mustard", "Other"];
  const sizeOptions = ["39", "40", "41", "42", "43", "44"];

  useEffect(() => {
    if (user && !user.isAdmin) navigate("/");

    const fetchData = async () => {
      try {
        const catRes = await axiosClient.get("/categories");
        setCategories(catRes.data);

        const prodRes = await axiosClient.get(`/products/${id}`);
        const product = prodRes.data;

        setName(product.name);
        setDescription(product.description);
        setCategory(product.category._id);
        setBasePrice(product.basePrice.toString());

        // 🔴 যদি ডাটাবেসে isActive ফলস থাকে তবেই ফলস হবে, পুরনো প্রোডাক্টের ক্ষেত্রে ডিফল্ট true দেখাবে ফর্মটিতে
        setIsActive(product.isActive !== false);

        const mappedVariants = product.variants.map((v: any) => {
          const isStandardColor = colorOptions.includes(v.color);
          return {
            colorOption: isStandardColor ? v.color : "Other",
            customColor: isStandardColor ? "" : v.color,
            size: v.size,
            stock: v.stock,
            file: null,
            existingImage: v.image,
          };
        });
        setVariants(mappedVariants);

        setLoading(false);
      } catch (error) {
        notify("Failed to load product data", "error");
        navigate("/admin/manage-products");
      }
    };

    fetchData();
  }, [id, user, navigate, notify]);

  const generateSKU = (
    prodName: string,
    colorOpt: string,
    customCol: string,
    size: string,
  ) => {
    const actualColor = colorOpt === "Other" ? customCol : colorOpt;
    if (!prodName || !actualColor || !size) return "PENDING...";
    const n = prodName.substring(0, 4).toUpperCase().replace(/\s/g, "");
    const c = actualColor.substring(0, 3).toUpperCase().replace(/\s/g, "");
    return `${n}-${c}-${size}`;
  };

  const handleVariantChange = (
    index: number,
    field: keyof IVariantUI,
    value: any,
  ) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    if (field === "colorOption" && value !== "Other") {
      newVariants[index].customColor = "";
    }
    setVariants(newVariants);
  };

  const addVariant = () => {
    setVariants([
      ...variants,
      {
        colorOption: "Black",
        customColor: "",
        size: "40",
        stock: 0,
        file: null,
      },
    ]);
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const submitHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const formData = new FormData();
    formData.append("name", name);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("basePrice", basePrice);
    formData.append("isActive", String(isActive)); // 🔴 ডাটাবেসে আপডেট করার জন্য পাঠানো হচ্ছে

    const variantsForDB = variants.map((v) => {
      const finalColor =
        v.colorOption === "Other" ? v.customColor : v.colorOption;
      return {
        color: finalColor,
        size: v.size,
        stock: v.stock,
        sku: generateSKU(name, v.colorOption, v.customColor, v.size),
        image: v.existingImage,
      };
    });

    formData.append("variants", JSON.stringify(variantsForDB));

    variants.forEach((v, index) => {
      if (v.file) {
        formData.append(`variantImage_${index}`, v.file);
      }
    });

    try {
      const config = {
        headers: {
          Authorization: `Bearer ${user?.token}`,
          "Content-Type": "multipart/form-data",
        },
      };
      await axiosClient.put(`/products/${id}`, formData, config);

      notify("Product updated successfully!", "success");
      navigate("/admin/manage-products");
    } catch (error: any) {
      notify(
        error.response?.data?.message || "Failed to update product",
        "error",
      );
    } finally {
      setSaving(false);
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
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/admin/manage-products")}
        sx={{ mb: 2 }}
      >
        Back to Products
      </Button>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom fontWeight="bold" color="primary">
          Edit Product
        </Typography>
        <Divider sx={{ mb: 4 }} />

        <form onSubmit={submitHandler}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Product Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="number"
                label="Base Price ($)"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Category</InputLabel>
                <Select
                  value={category}
                  label="Category"
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat._id} value={cat._id}>
                      {cat.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                multiline
                rows={1}
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Grid>

            {/* 🔴 isActive Switch UI */}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    color="success"
                  />
                }
                label={
                  isActive
                    ? "🟢 Active (Visible on Home Page)"
                    : "🔴 Inactive (Hidden from Customers)"
                }
              />
            </Grid>

            {/* Variants Section */}
            <Grid item xs={12}>
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                mt={2}
                mb={1}
              >
                <Typography variant="h6" fontWeight="bold">
                  Variants & Images
                </Typography>
                <Button
                  startIcon={<AddCircleIcon />}
                  variant="contained"
                  size="small"
                  onClick={addVariant}
                >
                  Add Variant
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />

              {variants.map((variant, index) => (
                <Box
                  key={index}
                  mb={2}
                  p={3}
                  bgcolor="#f8f9fa"
                  borderRadius={2}
                  border="1px solid #e0e0e0"
                >
                  <Grid container spacing={2} alignItems="center">
                    <Grid
                      item
                      xs={12}
                      sm={variant.colorOption === "Other" ? 2 : 3}
                    >
                      <FormControl fullWidth size="small" required>
                        <InputLabel>Color</InputLabel>
                        <Select
                          value={variant.colorOption}
                          label="Color"
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "colorOption",
                              e.target.value,
                            )
                          }
                        >
                          {colorOptions.map((color) => (
                            <MenuItem key={color} value={color}>
                              {color}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    {variant.colorOption === "Other" && (
                      <Grid item xs={12} sm={2}>
                        <TextField
                          fullWidth
                          size="small"
                          required
                          label="Type Color"
                          value={variant.customColor}
                          onChange={(e) =>
                            handleVariantChange(
                              index,
                              "customColor",
                              e.target.value,
                            )
                          }
                        />
                      </Grid>
                    )}

                    <Grid item xs={12} sm={2}>
                      <FormControl fullWidth size="small" required>
                        <InputLabel>Size</InputLabel>
                        <Select
                          value={variant.size}
                          label="Size"
                          onChange={(e) =>
                            handleVariantChange(index, "size", e.target.value)
                          }
                        >
                          {sizeOptions.map((size) => (
                            <MenuItem key={size} value={size}>
                              {size}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} sm={2}>
                      <TextField
                        fullWidth
                        size="small"
                        required
                        type="number"
                        label="Stock"
                        value={variant.stock}
                        onChange={(e) =>
                          handleVariantChange(
                            index,
                            "stock",
                            Number(e.target.value),
                          )
                        }
                      />
                    </Grid>

                    <Grid item xs={10} sm={2}>
                      <TextField
                        fullWidth
                        size="small"
                        disabled
                        label="Auto SKU"
                        value={generateSKU(
                          name,
                          variant.colorOption,
                          variant.customColor,
                          variant.size,
                        )}
                        sx={{ bgcolor: "#e9ecef" }}
                      />
                    </Grid>

                    <Grid
                      item
                      xs={2}
                      sm={1}
                      display="flex"
                      justifyContent="flex-end"
                    >
                      <IconButton
                        color="error"
                        onClick={() => removeVariant(index)}
                        disabled={variants.length === 1}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Grid>

                    <Grid item xs={12}>
                      <Box display="flex" alignItems="center" gap={2} mt={1}>
                        {variant.existingImage && !variant.file && (
                          <img
                            src={`http://localhost:5000${variant.existingImage}`}
                            alt="variant"
                            style={{
                              width: 40,
                              height: 40,
                              borderRadius: 4,
                              objectFit: "cover",
                            }}
                          />
                        )}
                        <Button
                          component="label"
                          variant="outlined"
                          color="secondary"
                          size="small"
                          startIcon={<PhotoCameraIcon />}
                        >
                          {variant.existingImage
                            ? "Change Image"
                            : "Upload Image"}
                          <input
                            type="file"
                            hidden
                            accept="image/*"
                            onChange={(e) =>
                              handleVariantChange(
                                index,
                                "file",
                                e.target.files?.[0],
                              )
                            }
                          />
                        </Button>
                        {variant.file && (
                          <Typography
                            variant="body2"
                            color="success.main"
                            fontWeight="bold"
                          >
                            New selected: {variant.file.name}
                          </Typography>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              ))}
            </Grid>

            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                disabled={saving}
              >
                {saving ? "Updating..." : "Update Product"}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}

export default EditProduct;
