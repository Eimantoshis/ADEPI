import React from 'react';
import { X, Printer, Download, Receipt } from 'lucide-react';

export function ReceiptModal({ order, business, onCancel }) {
    if (!order) return null;
    const {
        tableName,
        items = [],
        tip = 0,
        paymentType,
        createdAt,
        businessSector,
        employeeName
    } = order;

    // Group identical items together
    const groupedItems = items.reduce((acc, item) => {
        const key = `${item.displayName}-${item.unitPrice}`;
        if (!acc[key]) {
            acc[key] = {
                displayName: item.displayName,
                unitPrice: item.unitPrice,
                taxRate: item.taxRate,
                amount: 0,
                totalPrice: 0
            };
        }
        acc[key].amount += item.amount;
        acc[key].totalPrice += item.totalPrice;
        return acc;
    }, {});

    const groupedItemsArray = Object.values(groupedItems);

    const subtotalItems = items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);

    const tipAmount = Number(tip) || 0;
    const finalTotal = subtotalItems + tipAmount;
    const taxBreakdown = items.reduce((acc, item) => {
        const taxRate = String(item.taxRate || 0); 
        const taxAmount = item.totalPrice - (item.totalPrice / (1 + taxRate / 100));

        if (!acc[taxRate]) {
            acc[taxRate] = { rate: taxRate, amount: 0 };
        }
        acc[taxRate].amount += taxAmount;
        return acc;
    }, {});

    const formatDate = (date) => {
        return new Date(date).toLocaleString('lt-LT', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div id="receipt-modal" className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[70] p-4 animate-in fade-in duration-300">
            <div className="bg-white text-slate-900 rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden flex flex-col max-h-[90vh]">

                {/* Receipt Header */}
                <div className="px-8 pt-8 pb-4 text-center border-b border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                        <Receipt className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight">{business?.name || 'Business Name'}</h2>
                    <p className="text-slate-500 text-sm mt-1">{business?.address || 'Business Address'}</p>
                    <p className="text-slate-500 text-sm">{business?.phoneNumber || 'Phone Number'}</p>
                    <div className="mt-4 flex justify-between text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                        <span>{formatDate(createdAt || new Date())}</span>
                        <span>{businessSector === "CATERING" ? tableName : employeeName}</span>
                    </div>
                </div>

                {/* Items List */}
                <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4">
                    {groupedItemsArray.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-start text-sm">
                            <div className="flex-1 pr-4">
                                <div className="font-semibold text-slate-800">{item.displayName}</div>
                                <div className="text-slate-500 text-xs">
                                    {item.amount} x {item.unitPrice.toFixed(2)} €
                                </div>
                            </div>
                            <div className="font-bold text-slate-900">
                                {item.totalPrice.toFixed(2)} €
                            </div>
                        </div>
                    ))}
                </div>

                {/* Calculations Breakdown */}
                <div className="px-8 py-6 bg-slate-50 border-t border-dashed border-slate-200 space-y-2">
                    <div className="flex justify-between text-sm text-slate-600">
                        <span>Subtotal</span>
                        <span>{subtotalItems.toFixed(2)} €</span>
                    </div>

                    {tip > 0 && (
                        <div className="flex justify-between text-sm text-slate-600">
                            <span>Tip</span>
                            <span>{tipAmount.toFixed(2)} €</span>
                        </div>
                    )}

                    {/* Tax Breakdown */}
                    <div className="pt-2 mt-2 border-t border-slate-200">
                        {Object.values(taxBreakdown).map((tax) => (
                            <div key={tax.rate} className="flex justify-between text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                                <span>Tax Breakdown ({Number(tax.rate).toFixed(0)}%)</span>
                                <span>Inc. {tax.amount.toFixed(2)} €</span>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-between items-center pt-4 mt-2 border-t border-slate-900 border-double">
                        <span className="text-lg font-black uppercase tracking-tighter text-slate-900">Total</span>
                        <span className="text-2xl font-black text-slate-900">{finalTotal.toFixed(2)} €</span>
                    </div>

                    <div className="text-[10px] text-center text-slate-400 font-bold uppercase mt-4">
                        Payment Method: {paymentType}
                    </div>
                </div>

                {/* Actions */}
                <div className="p-6 bg-white flex gap-3 no-print">
                    <button
                        onClick={onCancel}
                        className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
                    >
                        Close
                    </button>
                    <button
                        onClick={() => window.print()}
                        className="flex-1 py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-lg shadow-slate-200 transition-all flex items-center justify-center gap-2"
                    >
                        <Printer className="w-5 h-5" />
                        Print
                    </button>
                </div>
            </div>
        </div>
    );
}