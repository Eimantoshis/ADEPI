import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.route.js";
import productRoutes from './routes/product.route.js';
import taxesRoutes from './routes/taxes.route.js';
import orderRoutes from "./routes/order.route.js";
import placesRoutes from "./routes/places.route.js";
import discountsRoutes from './routes/discounts.route.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

app.use(express.json({ limit: "5mb" })); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); 
app.use(cookieParser()); // Parse cookies for JWT

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/taxes", taxesRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/places", placesRoutes);
app.use('/api/discounts', discountsRoutes);


app.listen(PORT, () => {
    console.log(`Server is running on PORT:${PORT}`);
});