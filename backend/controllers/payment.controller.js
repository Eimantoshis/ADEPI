import dotenv from 'dotenv';
dotenv.config();
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createPaymentIntent = async (req, res) => {
  const { amount, currency } = req.body;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency,
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } 
  catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const refundPayment = async (req, res) => {
    try {
      const { paymentIntentId } = req.body;
  
      if (!paymentIntentId) {
        return res.status(400).json({ error: "Payment intent ID is required" });
      }
  
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
      });
  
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
      console.error("Stripe refund error:", error);
      res.status(500).json({ 
        error: error.message || "Failed to process refund" 
      });
    }
  };
