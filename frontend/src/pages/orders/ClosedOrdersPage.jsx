import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, X } from 'lucide-react';
import { BackButton } from "../../components/BackButton";
import { OrderListCard } from "../../components/OrderListCard";

function capitalizeFirst(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function ClosedOrdersPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [actionLoading, setActionLoading] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showNoRefundDialog, setShowNoRefundDialog] = useState(false);

    const [selectedOrder, setSelectedOrder] = useState(null);

    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const handleOrderClick = (orderId) => {
        setSelectedOrder(orders.find(order => order.id === orderId));
    };

    useEffect(() => {
        if(selectedOrder && selectedOrder.status === "PAID") {
            console.log("PAID");
            setConfirmAction({
                type: 'refund',
                title: 'Refund Order',
                message: `Are you sure you want to refund ${selectedOrder.total.toFixed(2)}€ 
                    for order at ${selectedOrder.tableName}? This action cannot be undone.`,
                confirmText: 'Refund',
                confirmingText: 'Refunding...',
                onConfirm: performRefund
            });
            setShowConfirmDialog(true);
        }
        else if(selectedOrder) {
            console.log("EFFECT");
            setShowNoRefundDialog(true);
        }
    }, [selectedOrder]);

    const performRefund = async () => {
        setShowConfirmDialog(false);
        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/orders/closed/${selectedOrder.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    status: "PAID",
                    payments: selectedOrder.payments
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to refund order');
            }

            await fetchOrders();
            showSuccess('Refund completed successfully');
        } catch (error) {
            setError(error.message || 'Failed to refund');
        } finally {
            setSelectedOrder(null);
            setActionLoading(false);
        }
    };

    useEffect(() => {
        if (showSuccessPopup) {
            const timer = setTimeout(() => {
                setShowSuccessPopup(false);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [showSuccessPopup]);

    const fetchOrders = async () => {
        try {
            const res = await fetch("/api/orders/closed", {
                credentials: "include",
            });
            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to fetch closed orders");
            }

            const mapped = (data.orders || []).map((o) => ({
                id: o.id,
                tableName: o.place?.placeName || "Table",
                total: parseFloat(o.price),
                createdAt: o.dateTime,
                payments: o.payments,
                user: o.user,
                status: o.status,
            }));

            setOrders(mapped);
        } catch (err) {
            console.error(err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const showSuccess = (message) => {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    };

    const totalClosed = orders.length;

    if (loading)
        return (
            <div className="flex items-center justify-center h-screen text-2xl font-semibold">
                Loading orders...
            </div>
        );
    if (error && !showConfirmDialog) return <p>Error: {error}</p>;

    return (
        <div>
            <BackButton to="/orders" /> {/* To make it go to main page */}

            <div className="flex justify-between items-center p-4 px-10">
                <div>Closed Orders</div>
                <div>Total: {totalClosed}</div>
            </div>

            {orders.length === 0 && (
                <div className="text-center mx-10 py-12 bg-white border-2 border-gray-300">
                    <p className="text-gray-500">No closed orders yet.</p>
                </div>
            )}

            {orders.map((order) => (
                <OrderListCard
                    key={order.id}
                    order={order}
                    onClick={handleOrderClick}
                />
            ))}

            {/* Confirmation Dialog For Refund */}
            {showConfirmDialog && confirmAction && selectedOrder.status === "PAID" && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-[60]" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                    <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
                        <div className="flex items-center mb-4">
                            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mr-4">
                                <AlertCircle className="w-6 h-6 text-orange-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900">
                                {confirmAction.title}
                            </h3>
                        </div>
                        
                        <p className="text-gray-600 mb-6 ml-16">
                            {confirmAction.message}
                        </p>
                        
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                        setSelectedOrder(null);
                                        setShowConfirmDialog(false)
                                    }
                                }
                                className="px-5 py-2 border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition rounded"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmAction.onConfirm}
                                className={`px-5 py-2 font-medium text-white transition rounded ${
                                    confirmAction.type === 'refund' 
                                        ? 'bg-red-500 hover:bg-red-600' 
                                        : 'bg-orange-500 hover:bg-orange-600'
                                }`}
                            >
                                {actionLoading ? confirmAction.confirmingText : confirmAction.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Dialog For Refunded/Cancelled Orders */}
            {showNoRefundDialog && (selectedOrder.status === "REFUNDED" || selectedOrder.status === "CANCELLED") && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-[60]" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                    <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
                        <div className="flex items-center mb-4">
                            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mr-4">
                                <AlertCircle className="w-6 h-6 text-orange-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900">
                                Order {capitalizeFirst(selectedOrder.status)}
                            </h3>
                        </div>
                        
                        <p className="text-gray-600 mb-6 ml-16">
                            Order with status {capitalizeFirst(selectedOrder.status)} cannot be refunded.
                        </p>
                        
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => {
                                        setSelectedOrder(null);
                                        setShowNoRefundDialog(false)
                                    }
                                }
                                className="px-5 py-2 border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition rounded"
                            >
                                Ok
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Popup */}
            {showSuccessPopup && (
                <div className="fixed top-4 right-4 z-[70] animate-slide-in">
                    <div className="bg-white rounded-lg shadow-lg border-2 border-green-500 p-4 flex items-center gap-3 min-w-[300px]">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                        <p className="text-gray-800 font-medium flex-1">
                            {successMessage}
                        </p>
                        <button
                            onClick={() => setShowSuccessPopup(false)}
                            className="text-gray-400 hover:text-gray-600 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes slide-in {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                .animate-slide-in {
                    animation: slide-in 0.3s ease-out;
                }
            `}</style>
        </div>
    );
}

export default ClosedOrdersPage;
