import express from "express";
import { createPaymentIntent, refundPayment } from "../controllers/payment.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.use(protectRoute);

router.post("/create-payment-intent", createPaymentIntent);
router.post("/refund", refundPayment);

export default router;
