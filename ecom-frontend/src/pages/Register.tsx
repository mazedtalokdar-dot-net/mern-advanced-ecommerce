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

function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { login } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const redirect = new URLSearchParams(location.search).get("redirect") || "/";

  const submitHandler = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword)
      return notify("Passwords do not match", "error");

    try {
      const response = await axiosClient.post("/auth/register", {
        firstName,
        lastName,
        email,
        password,
      });

      // 1. THE FIX: Flatten the data just like we did in Login!
      const userData = { ...response.data.user, token: response.data.token };
      login(userData);

      notify("Account created successfully!", "success");

      // 2. Smart Routing
      if (userData.isAdmin && redirect === "/") {
        navigate("/admin");
      } else {
        navigate(redirect);
      }
    } catch (error: any) {
      notify(error.response?.data?.message || "Registration failed", "error");
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10, mb: 10 }}>
      <Paper elevation={3} sx={{ p: 5 }}>
        <Typography variant="h4" align="center" gutterBottom fontWeight="bold">
          Create Account
        </Typography>
        <form onSubmit={submitHandler}>
          <Box display="flex" gap={2}>
            <TextField
              fullWidth
              required
              label="First Name"
              margin="normal"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <TextField
              fullWidth
              required
              label="Last Name"
              margin="normal"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </Box>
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
          <TextField
            fullWidth
            required
            label="Confirm Password"
            type="password"
            margin="normal"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button
            type="submit"
            variant="contained"
            color="success"
            fullWidth
            size="large"
            sx={{ mt: 3, mb: 2 }}
          >
            Register
          </Button>
        </form>
        <Box display="flex" justifyContent="center">
          <Typography variant="body2">
            Already have an account?{" "}
            <Link
              to={`/login?redirect=${redirect}`}
              style={{ fontWeight: "bold" }}
            >
              Sign In Here
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
export default Register;
