import { useState, useMemo } from "react";
import { Plus, X, Trash2 } from "lucide-react";

export function SplitBillModal({ items, onCancel, onConfirm }) {
    // max splits = number of items
    const maxSplits = items.length;

    // Start with 2 bills by default if we have enough items
    const [billCount, setBillCount] = useState(2);

    // assignments: { [orderItemId]: billIndex } (billIndex is 0-based)
    // Default: all to bill 0
    const [assignments, setAssignments] = useState(() => {
        const initial = {};
        items.forEach((item) => {
            initial[item.orderItemId] = 0;
        });
        return initial;
    });

    const handleAddSplit = () => {
        if (billCount < maxSplits) {
            setBillCount((prev) => prev + 1);
        }
    };

    const handleRemoveSplit = (indexToRemove) => {
        if (billCount <= 2) return; // Minimum 2 splits to make sense

        // Move items from removed bill to bill 0
        setAssignments((prev) => {
            const next = { ...prev };
            Object.keys(next).forEach((itemId) => {
                if (next[itemId] === indexToRemove) {
                    next[itemId] = 0;
                } else if (next[itemId] > indexToRemove) {
                    next[itemId] = next[itemId] - 1;
                }
            });
            return next;
        });
        setBillCount((prev) => prev - 1);
    };

    const assignItem = (itemId, billIndex) => {
        setAssignments((prev) => ({
            ...prev,
            [itemId]: billIndex,
        }));
    };

    // Calculate totals per bill
    const bills = useMemo(() => {
        const result = Array.from({ length: billCount }, (_, i) => ({
            index: i,
            items: [],
            total: 0,
        }));

        items.forEach((item) => {
            const billIndex = assignments[item.orderItemId] || 0;
            // Safety check in case billIndex is out of bounds
            const target = result[billIndex] ? result[billIndex] : result[0];

            target.items.push(item);
            target.total += item.totalPrice;
        });

        return result;
    }, [items, assignments, billCount]);

    const handleConfirm = () => {
        // Return array of groups, each group is a list of items
        const groups = bills.map((b) => b.items);

        const nonEmptyGroups = groups.filter(g => g.length > 0);

        if (nonEmptyGroups.length < 2) {
            if (!confirm("This will result in less than 2 valid orders. Continue?")) {
                return;
            }
        }

        onConfirm(bills.map(b => b.items));
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
            <div className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-2xl shadow-xl max-w-5xl w-full border border-slate-500/30 flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-white/10 flex justify-between items-center bg-white/5 rounded-t-2xl">
                    <h2 className="font-bold text-xl text-white">Split Bill</h2>
                    <div className="flex gap-2">
                        <button
                            onClick={handleAddSplit}
                            disabled={billCount >= maxSplits}
                            className="flex items-center gap-2 bg-blue-600/80 hover:bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition"
                        >
                            <Plus className="w-4 h-4" />
                            Add Split
                        </button>
                        <button
                            onClick={onCancel}
                            className="p-2 hover:bg-white/10 rounded-full text-slate-300 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content - Horizontal Scroll for bills */}
                <div className="flex-1 overflow-x-auto p-6">
                    <div className="flex gap-4 min-w-max h-full">
                        {bills.map((bill, index) => (
                            <div
                                key={index}
                                className="w-80 bg-slate-900/50 border border-white/10 rounded-xl flex flex-col h-full"
                            >
                                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5 rounded-t-xl">
                                    <span className="font-bold text-white">Bill #{index + 1}</span>
                                    {billCount > 2 && (
                                        <button
                                            onClick={() => handleRemoveSplit(index)}
                                            className="text-slate-400 hover:text-red-400 transition"
                                            title="Remove this split"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>

                                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                                    {bill.items.length === 0 ? (
                                        <div className="h-full flex items-center justify-center text-slate-500 text-sm italic">
                                            No items
                                        </div>
                                    ) : (
                                        bill.items.map((item) => (
                                            <div
                                                key={item.orderItemId}
                                                className="bg-slate-800 p-3 rounded-lg border border-white/5 group relative"
                                            >
                                                <div className="flex justify-between items-start mb-2">
                                                    <span className="text-sm text-white font-medium line-clamp-2">{item.displayName}</span>
                                                    <span className="text-sm text-green-300 font-mono whitespace-nowrap ml-2">{item.totalPrice.toFixed(2)}€</span>
                                                </div>

                                                {/* Move controls */}
                                                <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-white/5">
                                                    <span className="text-[10px] text-slate-500 uppercase w-full mb-1">Move to:</span>
                                                    {bills.map((targetBill, targetIndex) => {
                                                        if (targetIndex === index) return null;
                                                        return (
                                                            <button
                                                                key={targetIndex}
                                                                onClick={() => assignItem(item.orderItemId, targetIndex)}
                                                                className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-2 py-1 rounded transition"
                                                            >
                                                                #{targetIndex + 1}
                                                            </button>
                                                        )
                                                    })}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                <div className="p-4 border-t border-white/10 bg-white/5 rounded-b-xl">
                                    <div className="flex justify-between items-center text-lg font-bold text-white">
                                        <span>Total:</span>
                                        <span>{bill.total.toFixed(2)} €</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-white/10 bg-white/5 flex gap-3 justify-end rounded-b-2xl">
                    <button
                        onClick={onCancel}
                        className="px-6 py-3 rounded-xl text-slate-300 hover:bg-white/10 transition font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleConfirm}
                        className="bg-green-600 hover:bg-green-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-green-900/20 transition transform active:scale-95"
                    >
                        Confirm Split & Create Orders
                    </button>
                </div>
            </div>
        </div>
    );
}
