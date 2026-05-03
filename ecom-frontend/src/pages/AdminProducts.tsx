import { useState, useEffect } from "react";
import { Switch, FormControlLabel } from "@mui/material";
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
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";

// 🔴 UI State Interface Update
interface IVariantUI {
  colorOption: string; // Dropdown selection
  customColor: string; // Text field for 'Other' color
  size: string; // Dropdown selection (39-44)
  stock: number;
  file: File | null;
}

function AdminProducts() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [isActive, setIsActive] = useState(true);

  // 🔴 Dynamic Categories State
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>(
    [],
  );

  const [variants, setVariants] = useState<IVariantUI[]>([
    { colorOption: "Black", customColor: "", size: "40", stock: 0, file: null },
  ]);

  // Pre-defined options
  const colorOptions = ["Black", "Chocolate", "Mustard", "Other"];
  const sizeOptions = ["39", "40", "41", "42", "43", "44"];

  useEffect(() => {
    if (user && !user.isAdmin) navigate("/");

    // 🔴 Fetch Categories from Backend!
    const fetchCategories = async () => {
      try {
        const response = await axiosClient.get("/categories");
        setCategories(response.data);
      } catch (error) {
        console.error("Failed to load categories", error);
      }
    };

    fetchCategories();
  }, [user, navigate]);

  // Auto SKU Generator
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

    // Reset custom color if option is not 'Other'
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

    const formData = new FormData();
    formData.append("name", name);
    formData.append("description", description);
    formData.append("category", category);
    formData.append("basePrice", basePrice);
    formData.append("isActive", String(isActive));

    const variantsForDB = variants.map((v) => {
      // 🔴 Determine final color
      const finalColor =
        v.colorOption === "Other" ? v.customColor : v.colorOption;

      return {
        color: finalColor,
        size: v.size,
        stock: v.stock,
        sku: generateSKU(name, v.colorOption, v.customColor, v.size),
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
      await axiosClient.post("/products", formData, config);

      notify("Product created successfully!", "success");

      // Reset Form
      setName("");
      setDescription("");
      setBasePrice("");
      setCategory("");
      setVariants([
        {
          colorOption: "Black",
          customColor: "",
          size: "40",
          stock: 0,
          file: null,
        },
      ]);
    } catch (error: any) {
      notify(
        error.response?.data?.message || "Failed to create product",
        "error",
      );
    }
  };

  if (!user || !user.isAdmin) return null;

  return (
    <Container maxWidth="lg" sx={{ mt: 5, mb: 5 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom fontWeight="bold" color="primary">
          Add New Product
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

            {/* 🔴 Dynamic Category Dropdown */}
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel>Category</InputLabel>
                <Select
                  value={category}
                  label="Category"
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <MenuItem key={cat._id} value={cat._id}>
                        {cat.name}
                      </MenuItem>
                    ))
                  ) : (
                    <MenuItem value="" disabled>
                      Loading Categories...
                    </MenuItem>
                  )}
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

            {/* Dynamic Variants Section */}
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
                    {/* 🔴 Color Dropdown */}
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

                    {/* 🔴 Custom Color Input (Only visible if 'Other' is selected) */}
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

                    {/* 🔴 Size Dropdown (39-44) */}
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

                    {/* Auto SKU Field */}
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

                    {/* Variant Image Upload */}
                    <Grid item xs={12}>
                      <Box display="flex" alignItems="center" gap={2} mt={1}>
                        <Button
                          component="label"
                          variant="outlined"
                          color="secondary"
                          size="small"
                          startIcon={<PhotoCameraIcon />}
                        >
                          Upload Variant Image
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
                        {variant.file ? (
                          <Typography
                            variant="body2"
                            color="success.main"
                            fontWeight="bold"
                          >
                            Selected: {variant.file.name}
                          </Typography>
                        ) : (
                          <Typography variant="body2" color="error.main">
                            No image selected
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
                sx={{ mt: 2, py: 1.5, fontSize: "1.1rem" }}
              >
                Publish Product
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}

export default AdminProducts;
