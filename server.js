require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "User Management API is running" });
});

// Required assignment endpoints: /api/register, /api/login, /api/profile, /api/users
app.use("/api", userRoutes);

// Extended user-management endpoints from the original project
app.use("/api/users", userRoutes);
app.use("/uploads", express.static("uploads"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((error) => {
    console.error("Unable to start server:", error.message);
    process.exit(1);
  });

module.exports = app;
