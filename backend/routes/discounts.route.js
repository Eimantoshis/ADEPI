import express from "express";
import { getActiveDiscounts } from "../controllers/discounts.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.get("/active", protectRoute, getActiveDiscounts);

export default router;
