import { useState } from "react";
import {
  useStripe,
  useElements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
} from "@stripe/react-stripe-js";

function getDiscountLabelById(discounts, id) {
  if (!id) return null;
  const d = discounts?.find((x) => x.id === id);
  if (!d) return null;
  return d.percentDiscount
    ? `-${d.amount}%`
    : `-${Number(d.amount).toFixed(2)} €`;
}

export function OrderPaymentModal({
  tableName,
  items,
  total,
  discounts,
  onCancel,
  onConfirm,
}) {
  const [paidAmount, setPaidAmount] = useState(total.toFixed(2));
  const [tip, setTip] = useState("0.00");
  const [paymentType, setPaymentType] = useState("CASH"); // PaymentType enum
  const [message, setMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const stripe = useStripe();
  const elements = useElements();

  const handleConfirm = async () => {
    if (paymentType === "CARD") {
      const confirmed = window.confirm(
        "Are you sure you want to confirm this payment?"
      );
      if (!confirmed) return;
      if (!stripe || !elements) return;

      setIsProcessing(true);
      setMessage("");

      try {
        const res = await fetch("/api/payments/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: Math.round(parseFloat(paidAmount + tip) * 100), currency: "eur" }),
        });

        const { clientSecret } = await res.json();

        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: elements.getElement(CardNumberElement),
          },
        });

        if (error) {
          setMessage(error.message);
        } 
        else if (paymentIntent.status === "succeeded") {
          setMessage("Payment successful");
          setTimeout(() => 
            {
              onConfirm({ paymentSum: parseFloat(paidAmount), paymentType, tip: parseFloat(tip),  paymentId: paymentIntent.id});
            }, 2000);
        }
      } 
      catch (err) {
        setMessage("Something went wrong. Please try again.");
      }
      setIsProcessing(false);
    } 
    else {
      onConfirm({ paymentSum: parseFloat(paidAmount), paymentType, tip: parseFloat(tip), paymentId: null });
    }
  };



  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-gray-200 p-6 w-80 shadow-lg border border-black max-h-[90vh] overflow-y-auto">
        <h2 className="text-center font-semibold mb-3">{tableName}</h2>

        <div className="max-h-40 overflow-y-auto mb-2">
          {items.map((item) => (
            <div
              key={item.orderItemId}
              className="flex justify-between items-center px-4 py-2 bg-gray-900 text-white text-sm border-b border-gray-700"
            >
              <div className="leading-snug break-words min-w-0 flex-1">
                <span>{item.displayName}</span>{" "}
                {item.discountId && (
                  <span className="inline-block align-middle text-xs px-2 py-0.5 ml-1 rounded-full bg-green-700 text-white whitespace-nowrap">
                    {getDiscountLabelById(discounts, item.discountId)}
                  </span>
                )}
              </div>
              <span className="shrink-0 font-semibold">{item.totalPrice.toFixed(2)} €</span>
            </div>
          ))}
        </div>

        <div className="flex justify-between px-2 py-1 bg-gray-300 mb-3">
          <span className="font-semibold">Total:</span>
          <span className="font-semibold">{total.toFixed(2)} €</span>
        </div>

        <div className="mb-2">
          <label className="block text-sm font-semibold mb-1">Paid amount (€)</label>
          <input
            className="w-full border border-black px-2 py-1 bg-white"
            type="number"
            step="0.01"
            min={total.toFixed(2)}
            value={paidAmount}
            onChange={(e) => setPaidAmount(e.target.value)}
          />
        </div>

        <div className="mb-2">
          <label className="block text-sm font-semibold mb-1">Tip (€)</label>
          <input
            className="w-full border border-black px-2 py-1 bg-white"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={tip}
            onChange={(e) => setTip(Number(e.target.value))}
          />
        </div>

        <div className="flex items-center border border-black bg-white mb-4">
          <select
            className="flex-1 px-2 py-1 outline-none bg-white"
            value={paymentType}
            onChange={(e) => setPaymentType(e.target.value)}
          >
            <option value="CASH">Cash</option>
            <option value="CARD">Card</option>
            <option value="GIFT_CARD">Gift card</option>
          </select>
        </div>

        {/* Stripe Payment Form */}
        {paymentType === "CARD" && (
          <div className="mb-4 space-y-2">
            <div>
              <label className="block mb-1 font-medium">Card Number</label>
              <div className="p-2 border bg-white">
                <CardNumberElement  />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block mb-1 font-medium">Expiry Date</label>
                <div className="p-2 border bg-white">
                  <CardExpiryElement  />
                </div>
              </div>
              <div className="flex-1">
                <label className="block mb-1 font-medium">CVC</label>
                <div className="p-2 border bg-white">
                  <CardCvcElement />
                </div>
              </div>
            </div>
            {message && (
              <div
                className={`text-center mt-2 font-medium ${
                  message.includes("successful") ? "text-green-600" : "text-red-500"
                }`}
              >
                {message}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-between gap-3">
          <button
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-md border border-black"
            onClick={onCancel}
            disabled={isProcessing}
          >
            Cancel
          </button>
          <button
            className={`flex-1 py-2 rounded-md border border-black font-semibold text-white ${
              paymentType === "CARD"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-green-600 hover:bg-green-700"
            }`}
            onClick={handleConfirm}
            disabled={isProcessing}
          >
            {isProcessing ? "Processing..." : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}
