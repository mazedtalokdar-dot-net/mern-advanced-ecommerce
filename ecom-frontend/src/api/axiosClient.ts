import axios from "axios";

const axiosClient = axios.create({
  // This points to your Node.js server
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export default axiosClient;
