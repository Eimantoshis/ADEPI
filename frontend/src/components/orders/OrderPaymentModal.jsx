import { useState } from "react";


export function OrderPaymentModal({
  tableName,
  items,
  total,
  onCancel,
  onConfirm,
}) {
  const [paidAmount, setPaidAmount] = useState(total.toFixed(2));
  const [tip, setTip] = useState("0.00");
  const [paymentType, setPaymentType] = useState("CASH"); // PaymentType enum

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
              className="flex justify-between px-2 py-1 bg-gray-900 text-white text-sm border-b border-gray-700"
            >
              <span>{item.displayName}</span>
              <span>{item.totalPrice.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <div className="flex justify-between px-2 py-1 bg-gray-300 mb-3">
          <span className="font-semibold">Total:</span>
          <span className="font-semibold">{total.toFixed(2)}</span>
        </div>

        <input
          className="w-full border border-black px-2 py-1 mb-2 bg-white"
          type="number"
          step="0.01"
          value={paidAmount}
          onChange={(e) => setPaidAmount(e.target.value)}
        />

        <input
          className="w-full border border-black px-2 py-1 mb-2 bg-white"
          type="number"
          step="0.01"
          placeholder="Tip"
          value={tip}
          onChange={(e) => setTip(e.target.value)}
        />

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
          <div className="px-2 text-lg">›</div>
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
