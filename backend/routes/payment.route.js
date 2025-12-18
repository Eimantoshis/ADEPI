import express from "express";
import { createPaymentIntent, refundPayment } from "../controllers/payment.controller.js";

const router = express.Router();

router.post("/create-payment-intent", createPaymentIntent);
router.post("/refund", refundPayment);

export default router;
