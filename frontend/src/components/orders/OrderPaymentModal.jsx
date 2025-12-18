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
  const [paymentType, setPaymentType] = useState("CASH"); // PaymentType enum

  useEffect(() => {
    if (paymentType !== "CASH") {
      setPaidAmount(total.toFixed(2));
    }
  }, [paymentType, total]);
  <input
    className="w-full border border-black px-2 py-1 bg-white disabled:bg-gray-200 disabled:text-gray-600"
    type="number"
    step="0.01"
    min={total.toFixed(2)}
    value={paidAmount}
    onChange={(e) => setPaidAmount(e.target.value)}
    disabled={paymentType !== "CASH"}
  />


  const paid = parseFloat(paidAmount) || 0;

  const change =
    paymentType === "CASH" && paid > total
      ? paid - total
      : 0;


  const handleConfirm = () => {
    const payload = {
      paymentSum: parseFloat(paidAmount) || 0,
      paymentType,
      tip: parseFloat(tip) || 0,
    };
    onConfirm(payload);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-gray-200 p-6 w-80 shadow-lg border border-black">
        <h2 className="text-center font-semibold mb-3">{tableName}</h2>

        <div className="max-h-40 overflow-y-auto mb-2">
          {items.map((item) => (
            <div
              key={item.orderItemId}
              className="flex justify-between items-center px-4 py-2 bg-gray-900 text-white text-sm border-b border-gray-700"
            >
              <div className="leading-snug break-words min-w-0 flex-1">
                <span className="align-middle">
                  {item.displayName}
                </span>
                {" "}
                {item.discountId && (
                  <span className="inline-block align-middle text-xs px-2 py-0.5 ml-1 rounded-full bg-green-700 text-white whitespace-nowrap">
                    {getDiscountLabelById(discounts, item.discountId)}
                  </span>
                )}
              </div>

              <span className="shrink-0 font-semibold">
                {item.totalPrice.toFixed(2)} €
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-between px-2 py-1 bg-gray-300 mb-3">
          <span className="font-semibold">Total:</span>
          <span className="font-semibold">{total.toFixed(2)} €</span>
        </div>

        <div className="mb-2">
          <label className="block text-sm font-semibold mb-1">
            Paid amount (€)
          </label>

          <input
            className="w-full border border-black px-2 py-1 bg-white disabled:bg-gray-200 disabled:text-gray-600"
            type="number"
            step="0.01"
            min={total.toFixed(2)}
            value={paidAmount}
            onChange={(e) => setPaidAmount(e.target.value)}
            disabled={paymentType !== "CASH"}
          />

        </div>

        {paymentType === "CASH" && change > 0 && (
          <div className="mt-2 px-2 py-1 bg-green-200 border border-green-700 text-green-900 font-semibold text-sm">
            Change: {change.toFixed(2)} €
          </div>
        )}

        <div className="mb-2">
          <label className="block text-sm font-semibold mb-1">
            Tip (€)
          </label>

          <input
            className="w-full border border-black px-2 py-1 bg-white"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={tip}
            onChange={(e) => setTip(e.target.value)}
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

        <div className="flex justify-between gap-3">
          <button
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-md border border-black"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-md border border-black"
            onClick={handleConfirm}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
