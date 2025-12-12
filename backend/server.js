import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.route.js";
import bussinessRoutes from "./routes/business.route.js";
import productRoutes from './routes/product.route.js';
import taxesRoutes from './routes/taxes.route.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json({ limit: "5mb" })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); 
app.use(cookieParser()); // Parse cookies for JWT

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/business", bussinessRoutes); 
app.use("/api/products", productRoutes);
app.use("/api/taxes", taxesRoutes);


app.listen(PORT, () => {
    console.log(`Server is running on PORT:${PORT}`);
});