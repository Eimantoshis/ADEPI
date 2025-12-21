import dotenv from "dotenv";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.route.js";
import reservationsRoute from "./routes/reservations.route.js";
import bussinessRoutes from "./routes/business.route.js";
import productRoutes from './routes/product.route.js';
import taxesRoutes from './routes/taxes.route.js';
import orderRoutes from "./routes/order.route.js";
import placesRoutes from "./routes/places.route.js";
import discountRoutes from "./routes/discounts.route.js";
import paymentRoutes from "./routes/payment.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// MIDDLEWARE ---------------------
app.use(
    cors({
        origin: "http://localhost:3000",
        credentials: true,
    })
);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/business", bussinessRoutes); 
app.use("/api/products", productRoutes);
app.use("/api/taxes", taxesRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/places", placesRoutes);
app.use("/api/reservations", reservationsRoute);
app.use("/api/discounts", discountRoutes);
app.use("/api/payments", paymentRoutes);

// START SERVER -------------------
app.listen(PORT, () => {
    console.log(`Server is running on PORT:${PORT}`);
});
