import { useState } from "react";
import {
  Container,
  TextField,
  Button,
  Typography,
  Paper,
  Box,
} from "@mui/material";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import axiosClient from "../api/axiosClient";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const location = useLocation();
  const redirect = new URLSearchParams(location.search).get("redirect") || "/";

  const submitHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password)
      return notify("Please enter email and password", "warning");

    try {
      const response = await axiosClient.post("/auth/login", {
        email,
        password,
      });

      // 1. Flatten the data for React
      const userData = { ...response.data.user, token: response.data.token };
      login(userData);

      notify(`Welcome back, ${userData.firstName}!`, "success");

      // 2. Smart Routing: Admins go to the dashboard, Users go to the homepage/cart
      if (userData.isAdmin && redirect === "/") {
        navigate("/admin");
      } else {
        navigate(redirect);
      }
    } catch (error: any) {
      notify(error.response?.data?.message || "Invalid credentials", "error");
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Paper elevation={3} sx={{ p: 5 }}>
        <Typography variant="h4" align="center" gutterBottom fontWeight="bold">
          Sign In
        </Typography>
        <form onSubmit={submitHandler}>
          <TextField
            fullWidth
            required
            label="Email"
            type="email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            fullWidth
            required
            label="Password"
            type="password"
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            sx={{ mt: 3, mb: 2 }}
          >
            Sign In
          </Button>
        </form>
        <Box display="flex" justifyContent="center">
          <Typography variant="body2">
            New Customer?{" "}
            <Link
              to={`/register?redirect=${redirect}`}
              style={{ fontWeight: "bold" }}
            >
              Register Here
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
export default Login;
