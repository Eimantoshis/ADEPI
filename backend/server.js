import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.route.js";
import reservationsRoute from "./routes/reservations.route.js";
import placesRoutes from "./routes/places.route.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// MIDDLEWARE ---------------------
app.use(
    cors({
        origin: "http://localhost:3000",  // tavo frontend URL
        credentials: true,                 // <--- leidžia siųsti cookies
    })
);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ROUTES -------------------------
app.use("/api/auth", authRoutes);
app.use("/api/reservations", reservationsRoute);
app.use("/api", placesRoutes);

// START SERVER -------------------
app.listen(PORT, () => {
    console.log(`Server is running on PORT:${PORT}`);
});
