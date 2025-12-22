import { useState, useEffect, useRef } from "react";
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
  businessSector,
  tableName,
  items,
  total,
  discounts,
  onCancel,
  onConfirm,
  initialPaidAmount,
  initialTip,
  initialPaymentType,
  onStateChange,
}) {
  const grandTotal = total;
  const isFirstRender = useRef(true);

  const [paidAmount, setPaidAmount] = useState(
    initialPaidAmount !== undefined ? initialPaidAmount : grandTotal.toFixed(2)
  );
  const [tip, setTip] = useState(initialTip !== undefined ? initialTip : "0.00");
  const [paymentType, setPaymentType] = useState(
    initialPaymentType !== undefined ? initialPaymentType : "CARD"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cardComplete, setCardComplete] = useState({
    cardNumber: false,
    cardExpiry: false,
    cardCvc: false,
  });
  const stripe = useStripe();
  const elements = useElements();

  // Group identical items together
  const groupedItems = items.reduce((acc, item) => {
    const key = `${item.displayName}-${item.unitPrice}-${item.discountId || 'no-discount'}`;
    if (!acc[key]) {
      acc[key] = {
        ...item,
        amount: 0,
        totalPrice: 0
      };
    }
    acc[key].amount += (item.amount || 1);
    acc[key].totalPrice += item.totalPrice;
    return acc;
  }, {});

  const groupedItemsArray = Object.values(groupedItems);

  useEffect(() => {
    if (onStateChange) {
      onStateChange({
        paidAmount,
        tip,
        paymentType,
      });
    }
  }, [paidAmount, tip, paymentType, onStateChange]);

  // Only sync paid amount when payment type changes to non-CASH
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
    } else {
      // Only update if payment type is not CASH (for CARD/GIFT_CARD, paid should equal total)
      if (paymentType !== "CASH") {
        setPaidAmount(grandTotal.toFixed(2));
      }
    }
  }, [paymentType, grandTotal]);

  const paid = parseFloat(paidAmount) || 0;
  const tipValue = parseFloat(tip) || 0;

  const change =
    paymentType === "CASH"
      ? paid - grandTotal - tip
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
        setIsSubmitting(false);
        return;
      }

      onConfirm({
        paymentSum: paid,
        paymentType,
        tip: tipValue,
        paymentMethodId: paymentMethod.id,
        itemsTotal: total,
      });
    } else {
      onConfirm({
        paymentSum: paid,
        paymentType,
        tip: tipValue,
        itemsTotal: total,
      });
    }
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

  const isCardComplete = cardComplete.cardNumber && cardComplete.cardExpiry && cardComplete.cardCvc;
  const canConfirm = paymentType === "CASH" 
    ? change >= 0 
    : paymentType === "CARD" 
      ? isCardComplete 
      : true;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-500/30">
          <h2 className="font-bold text-xl text-white text-center">
            Payment for {businessSector === "CATERING" ? tableName : "Visit"}
          </h2>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-6 max-h-[60vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full">

          {/* Items */}
          <div className="space-y-2">
            {groupedItemsArray.map((item, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center bg-white/5 px-4 py-3 rounded-lg"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-white text-sm">
                    <span className="font-semibold">{item.amount}x</span> {item.displayName}
                  </div>
                  {item.discountId && (
                    <span className="text-xs text-green-300">
                      {getDiscountLabelById(discounts, item.discountId)}
                    </span>
                  )}
                </div>
                <div className="text-white font-semibold ml-3">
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
              type="text"
              value={paidAmount}
              onChange={(e) => {
                const value = e.target.value;
                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                  setPaidAmount(value);
                }
              }}
              onKeyDown={(e) => {
                if (paymentType === "CASH") {
                  if (!/[\d\.]|Backspace|Delete|Tab|ArrowLeft|ArrowRight|ArrowUp|ArrowDown/.test(e.key)) {
                    e.preventDefault();
                  }
                  
                  if (e.key === '.' && e.target.value.includes('.')) {
                    e.preventDefault();
                  }
                  
                  if (e.key === 'e' || e.key === 'E' || e.key === '-' || e.key === '+') {
                    e.preventDefault();
                  }
                }
              }}
              onBlur={(e) => {
                // Format to 2 decimal places when field loses focus
                const value = e.target.value;
                if (value && value !== '.' && !isNaN(value)) {
                  setPaidAmount(parseFloat(value).toFixed(2));
                }
              }}
              readOnly={paymentType !== "CASH"}
              className="w-full mt-1 px-4 py-3 bg-slate-700/50 border border-slate-500/30 text-white rounded-xl focus:outline-none focus:border-slate-400"
            />
          </div>

          {/* Tip */}
          <div>
            <label className="text-slate-300 text-sm">Tip</label>
            <input
              type="text"  
              value={tip}
              onChange={(e) => {
                const value = e.target.value;
                if (value === '' || /^\d*\.?\d*$/.test(value)) {
                  setTip(value);
                }
              }}
              onKeyDown={(e) => {
                if (!/[\d\.]|Backspace|Delete|Tab|ArrowLeft|ArrowRight|ArrowUp|ArrowDown/.test(e.key)) {
                  e.preventDefault();
                }
                
                if (e.key === '.' && e.target.value.includes('.')) {
                  e.preventDefault();
                }

                if (e.key === 'e' || e.key === 'E' || e.key === '-' || e.key === '+') {
                  e.preventDefault();
                }
              }}
              onBlur={(e) => {
                const value = e.target.value;
                if (value && value !== '.' && !isNaN(value)) {
                  setTip(parseFloat(value).toFixed(2));
                }
              }}
              className="w-full mt-1 px-4 py-3 bg-slate-700 text-white rounded-lg 
                        [&::-webkit-inner-spin-button]:appearance-none 
                        [&::-webkit-outer-spin-button]:appearance-none 
                        [&::-moz-appearance]:textfield"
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
                <label className="text-slate-300 text-sm">Card Number *</label>
                <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                  <CardNumberElement 
                    options={cardOptions}
                    onChange={(e) => setCardComplete(prev => ({ ...prev, cardNumber: e.complete }))}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-slate-300 text-sm">Expiry Date *</label>
                  <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                    <CardExpiryElement 
                      options={cardOptions}
                      onChange={(e) => setCardComplete(prev => ({ ...prev, cardExpiry: e.complete }))}
                    />
                  </div>
                </div>
                <div className="flex-1">
                  <label className="text-slate-300 text-sm">CVC *</label>
                  <div className="p-3 border border-slate-500/30 rounded-lg bg-slate-700">
                    <CardCvcElement 
                      options={cardOptions}
                      onChange={(e) => setCardComplete(prev => ({ ...prev, cardCvc: e.complete }))}
                    />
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
            disabled={isSubmitting || !canConfirm}
            className="flex-1 bg-green-600 text-white py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}