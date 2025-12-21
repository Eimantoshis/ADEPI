import { useState, useEffect } from "react";
import {
  useElements,
  useStripe,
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
  const grandTotal = total;

  const [paidAmount, setPaidAmount] = useState(grandTotal.toFixed(2));
  const [tip, setTip] = useState("0.00");
  const [paymentType, setPaymentType] = useState("CARD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const stripe = useStripe();
  const elements = useElements();

  // Sync paid amount when payment type or total changes
  useEffect(() => {
    setPaidAmount(grandTotal.toFixed(2));
  }, [paymentType, grandTotal]);

  const paid = parseFloat(paidAmount) || 0;
  const tipValue = parseFloat(tip) || 0;

  const change =
    paymentType === "CASH"
      ? paid - grandTotal
      : 0;

  const handleConfirm = async () => {
    setIsSubmitting(true);
  
    let paymentMethodId = null;
  
    if (paymentType === "CARD") {
      if (!stripe || !elements) {
        setIsSubmitting(false);
        return;
      }
      
      const cardElement = elements.getElement(CardNumberElement);
      
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });
      
      if (error) {
        console.error(error.message);
        alert(error.message);
        setIsSubmitting(false);
        return;
      }
      
      paymentMethodId = paymentMethod.id;
    }
  
    onConfirm({
      paymentSum: paid,
      paymentType,
      tip: tipValue,
      paymentMethodId,
    });
    
    setIsSubmitting(false);
  };
  const handlePaidAmountChange = (e) => {
    if (paymentType === "CASH") {
      setPaidAmount(e.target.value);
    }
  };

  const cardOptions = {
    style: {
      base: {
        color: "#fff",
        fontSize: "16px",
        fontFamily: "Inter, sans-serif",
        "::placeholder": {
          color: "#cbd5e1",
        },
        backgroundColor: "transparent",
        iconColor: "#fff",
      },
      invalid: {
        color: "#f87171",
        iconColor: "#f87171",
      },
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-500/30">
          <h2 className="font-bold text-xl text-white text-center">
            Payment for {tableName}
          </h2>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-6 max-h-[60vh] overflow-y-auto">

          {/* Items */}
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.orderItemId}
                className="flex justify-between items-center bg-white/5 px-4 py-3 rounded-lg"
              >
                <div className="min-w-0">
                  <div className="text-white text-sm truncate">
                    {item.displayName}
                  </div>
                  {item.discountId && (
                    <span className="text-xs text-green-300">
                      {getDiscountLabelById(discounts, item.discountId)}
                    </span>
                  )}
                </div>
                <div className="text-white font-semibold">
                  {item.totalPrice.toFixed(2)} €
                </div>
              </div>
            ))}
          </div>

          {/* Totals Breakdown */}
          <div className="bg-white/5 p-4 rounded-xl space-y-2 border border-white/10">
            <div className="flex justify-between text-white font-bold">
              <span>Total</span>
              <span>{grandTotal.toFixed(2)} €</span>
            </div>
          </div>

          {/* Amount paid */}
          <div>
            <label className="text-slate-300 text-sm font-medium">Amount paid</label>
            <input
              type="number"
              step="0.01"
              value={paidAmount}
              onChange={handlePaidAmountChange}
              readOnly={paymentType !== "CASH"}
              className="w-full mt-1 px-4 py-3 bg-slate-700/50 border border-slate-500/30 text-white rounded-xl focus:outline-none focus:border-slate-400"
            />
          </div>

          {/* Tip */}
          <div>
            <label className="text-slate-300 text-sm">Tip</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              className="w-full mt-1 px-4 py-3 bg-slate-700 text-white rounded-lg"
            />
          </div>

          {/* Payment method */}
          <div>
            <label className="text-slate-300 text-sm">Payment method</label>
            <select
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value)}
              className="w-full mt-1 px-4 py-3 bg-slate-700 text-white rounded-lg"
            >
              <option value="CASH">Cash</option>
              <option value="CARD">Card</option>
              <option value="GIFT_CARD">Gift Card</option>
            </select>
          </div>

          {/* Change / insufficient */}
          {paymentType === "CASH" && Number(change).toFixed(2) > 0 && (
            <div className="bg-green-500/10 border border-green-500/30 p-3 rounded-lg text-green-300">
              Change: {change.toFixed(2)} €
            </div>
          )}

          {paymentType === "CASH" && Number(change).toFixed(2) < 0 && (
            <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-lg text-red-300">
              Missing: {Math.abs(change).toFixed(2)} €
            </div>
          )}
          {paymentType === "CARD" && (
          <div className="mb-4 space-y-2">
            <div>
              <label className="text-slate-300 text-sm">Card Number</label>
              <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                <CardNumberElement options={cardOptions}/>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-slate-300 text-sm">Expiry Date</label>
                <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                  <CardExpiryElement options={cardOptions}/>
                </div>
              </div>
              <div className="flex-1">
                <label className="text-slate-300 text-sm">CVC</label>
                <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                  <CardCvcElement options={cardOptions}/>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>

        

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-500/30 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-slate-600 text-white py-3 rounded-lg"
          >
            Cancel
          </button>

          <button
            onClick={handleConfirm}
            disabled={isSubmitting || (paymentType === "CASH" && change < 0)}
            className="flex-1 bg-green-600 text-white py-3 rounded-lg disabled:opacity-50"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}