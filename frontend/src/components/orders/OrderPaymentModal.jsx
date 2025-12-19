import { useState, useEffect } from "react";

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
  const [paymentType, setPaymentType] = useState("CARD");
  const [isSubmitting, setIsSubmitting] = useState(false);


  // Update paid amount to match total when payment type changes
  useEffect(() => {
    if (paymentType === "CASH") {
      // Round to nearest 0.01 for cash
      const roundedTotal = Math.round(total * 100) / 100;
      setPaidAmount(roundedTotal.toFixed(2));
    } else {
      // For card/gift card, paid amount should exactly match total
      setPaidAmount(total.toFixed(2));
    }
  }, [paymentType, total]);

  const handleConfirm = () => {
    setIsSubmitting(true);
    const payload = {
      paymentSum: parseFloat(paidAmount) || 0,
      paymentType,
      tip: parseFloat(tip) || 0,
    };
    onConfirm(payload);
  };

  const handlePaidAmountChange = (e) => {
    if (paymentType === "CASH") {
      setPaidAmount(e.target.value);
    }
  };

  const finalTotal = parseFloat(paidAmount || 0) + parseFloat(tip || 0);
  const change = finalTotal - total;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-500/30">
          <h2 className="font-bold text-xl text-white text-center">
            Payment for {tableName}
          </h2>
          <p className="text-slate-300 text-sm text-center mt-1">
            Complete the payment details
          </p>
        </div>

        {/* Content */}
        <div className="px-6 py-4 max-h-[60vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
          {/* Order Items */}
          <div className="mb-6">
            <h3 className="font-semibold text-white mb-3">Order Items</h3>
            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.orderItemId}
                  className="flex items-center justify-between px-4 py-3 bg-white/5 rounded-lg border border-white/10 hover:bg-white/10 transition"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium truncate">
                      {item.displayName}
                    </div>
                    {item.discountId && (
                      <span className="inline-block text-xs px-2 py-0.5 mt-1 rounded-full bg-green-500/20 text-green-300 border border-green-400/30">
                        {getDiscountLabelById(discounts, item.discountId)}
                      </span>
                    )}
                  </div>
                  <div className="ml-4 font-semibold text-white whitespace-nowrap">
                    {item.totalPrice.toFixed(2)} €
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white/5 rounded-xl p-4 mb-6 border border-white/10">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-300">Subtotal:</span>
                <span className="text-white font-medium">{total.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-300">Items:</span>
                <span className="text-white font-medium">{items.length}</span>
              </div>
              <div className="border-t border-white/20 pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-white">Total:</span>
                  <span className="text-lg font-bold text-white">{total.toFixed(2)} €</span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Amount Paid
              </label>
              <div className="relative">
                <input
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white text-lg font-medium focus:outline-none focus:border-slate-400 transition [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-moz-appearance]:textfield"
                  type="number"
                  step="0.01"
                  min={paymentType === "CASH" ? "0" : total.toFixed(2)}
                  value={paidAmount}
                  onChange={handlePaidAmountChange}
                  readOnly={paymentType !== "CASH"}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  €
                </div>
              </div>
              {paymentType !== "CASH" && (
                <p className="text-slate-400 text-xs mt-2">
                  Amount is locked to total for {paymentType.toLowerCase()} payments
                </p>
              )}
              {paymentType === "CASH" && change < 0 && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mt-4">
                <div className="flex justify-between items-center">
                  <span className="text-red-300 font-medium">Insufficient:</span>
                  <span className="text-red-300 font-bold text-lg">
                    {Math.abs(change).toFixed(2)} €
                  </span>
                </div>
                <p className="text-red-400/80 text-sm mt-2">
                  Amount paid is less than total. Please collect the remaining amount.
                </p>
              </div>
            )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Tip Amount
              </label>
              <div className="relative">
                <input
                  className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white text-lg font-medium focus:outline-none focus:border-slate-400 transition [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-moz-appearance]:textfield"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={tip}
                  onChange={(e) => setTip(e.target.value)}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  €
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Payment Method
              </label>
              <select
                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition cursor-pointer"
                value={paymentType}
                onChange={(e) => {
                  setPaymentType(e.target.value);
                  if (e.target.value !== 'CASH') {
                    setCashAmount(0); // Reset cash amount if not CASH
                  }
                }}
              >
                <option value="CASH" className="bg-slate-800">Cash</option>
                <option value="CARD" className="bg-slate-800">Card</option>
                <option value="GIFT_CARD" className="bg-slate-800">Gift Card</option>
              </select>
            </div>

            {/* Change Calculation */}
            {paymentType === "CASH" && change > 0 && (
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 mt-4">
                <div className="flex justify-between items-center">
                  <span className="text-blue-300 font-medium">Change:</span>
                  <span className="text-blue-300 font-bold text-lg">
                    {change.toFixed(2)} €
                  </span>
                </div>
                <p className="text-blue-400/80 text-sm mt-2">
                  Return {change.toFixed(2)} € to customer
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-500/30">
          <div className="flex gap-3">
            <button
              className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              onClick={handleConfirm}
              disabled={isSubmitting || (paymentType === "CASH" && change < 0)}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </>
              ) : (
                'Confirm Payment'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}