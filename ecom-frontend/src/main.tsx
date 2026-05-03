import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";

// We can customize colors here later!
const theme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1976d2", // A nice standard blue
    },
    secondary: {
      main: "#9c27b0",
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      {/* CssBaseline kicks off an elegant, consistent, and simple baseline to build upon. */}
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);
