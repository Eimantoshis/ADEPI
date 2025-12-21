import dotenv from 'dotenv';
dotenv.config();
import Stripe from "stripe";
import { logInfo, logWarn, logError } from "../lib/logger.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createPaymentIntent = async (req, res) => {
  const { amount, currency } = req.body;
  logInfo('createPaymentIntent request received', { amount, currency, ip: req.ip });

  try {
    const paymentIntent = await stripe.paymentIntents.create({ amount, currency });
    logInfo('PaymentIntent created successfully', { paymentIntentId: paymentIntent.id, amount, currency });
    res.json({ clientSecret: paymentIntent.client_secret });
  } 
  catch (error) {
    logError('Error creating PaymentIntent', error, { amount, currency });
    res.status(500).json({ error: error.message });
  }
};

export const refundPayment = async (req, res) => {
  const { paymentIntentId } = req.body;
  logInfo('refundPayment request received', { paymentIntentId, ip: req.ip });

  try {
    if (!paymentIntentId) {
      logWarn('Missing paymentIntentId in refundPayment request', { ip: req.ip });
      return res.status(400).json({ error: "Payment intent ID is required" });
    }

    const refund = await stripe.refunds.create({ payment_intent: paymentIntentId });
    logInfo('Refund created successfully', { refundId: refund.id, paymentIntentId, amount: refund.amount, status: refund.status });

    res.status(200).json({
      success: true,
      refund: {
        id: refund.id,
        amount: refund.amount,
        status: refund.status,
      },
    });
  } 
  catch (error) {
    logError('Error processing refundPayment', error, { paymentIntentId });
    res.status(500).json({ error: error.message || "Failed to process refund" });
  }
};
