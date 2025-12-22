import { useEffect, useState } from "react";
import { ArrowLeft, AlertCircle, CheckCircle, X, Archive, ReceiptText, RotateCcw } from 'lucide-react';
import { ReceiptModal } from "../../components/orders/ReceiptModal";
import "../../print.css";

function capitalizeFirst(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function formatTimeAgo(value) {
    const createdTime = new Date(value).getTime();
    const now = Date.now();
    const diffMs = now - createdTime;
    const diffMinutes = Math.floor(diffMs / 60000);

    if (diffMinutes < 1) return "Just now";
    if (diffMinutes === 1) return "1 min ago";
    if (diffMinutes < 60) return `${diffMinutes} mins ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours === 1) return "1 hour ago";
    if (diffHours < 24) return `${diffHours} hours ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "1 day ago";
    return `${diffDays} days ago`;
}

// Helper function to get status configuration
const getStatusConfig = (status) => {
    switch (status?.toUpperCase()) {
        case "PAID":
            return {
                border: "border-green-500/30",
                text: "text-green-300",
                bg: "bg-green-500/10",
                icon: "💰",
                label: "Paid"
            };
        case "CANCELLED":
            return {
                border: "border-red-500/30",
                text: "text-red-300",
                bg: "bg-red-500/10",
                icon: "❌",
                label: "Cancelled"
            };
        case "REFUNDED":
            return {
                border: "border-yellow-500/30",
                text: "text-yellow-300",
                bg: "bg-yellow-500/10",
                icon: "↩️",
                label: "Refunded"
            };
        case "IN_PROGRESS":
            return {
                border: "border-blue-500/30",
                text: "text-blue-300",
                bg: "bg-blue-500/10",
                icon: "⏳",
                label: "In Progress"
            };
        default:
            return {
                border: "border-slate-500/30",
                text: "text-slate-300",
                bg: "bg-slate-500/10",
                icon: "❓",
                label: capitalizeFirst(status) || "Unknown"
            };
    }
};

function ClosedOrdersPage({ user }) {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [actionLoading, setActionLoading] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showNoRefundDialog, setShowNoRefundDialog] = useState(false);
    const [showNoRefundBusinessAdminDialog, setShowNoRefundBusinessAdminDialog] = useState(false);

    const [selectedOrder, setSelectedOrder] = useState(null);

    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const [showReceipt, setShowReceipt] = useState(false);
    const [orderForReceipt, setOrderForReceipt] = useState(null);
    const [businessData, setBusinessData] = useState(null);

    const[businessSector, setBusinessSector] = useState(null);

    const handleOrderClick = (orderId) => {
        setSelectedOrder(orders.find(order => order.id === orderId));
    };

    useEffect(() => {
        if (selectedOrder && user?.role === "BUSINESS_ADMIN") {
            setShowNoRefundBusinessAdminDialog(true);
        }
        else if (selectedOrder && selectedOrder.status === "PAID") {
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
        else if (selectedOrder) {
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
        const fetchBusiness = async () => {
            try {
                const res = await fetch("/api/business", { credentials: "include" });
                const data = await res.json();
                if (res.ok && data.businesses?.length > 0) {
                    setBusinessData(data.businesses[0]);
                }
            } catch (e) {
                console.error("Failed to fetch business data", e);
            }
        };
        fetchBusiness();
    }, []);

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
                employee: o.employee,
                status: o.status,
                items: o.items?.map(i => ({
                    displayName: i.product.name,
                    amount: i.amount,
                    unitPrice: Number(i.price),
                    totalPrice: Number(i.price) * i.amount,
                    taxRate: Number(i.product.tax?.value || 0)
                })) || []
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
        if(businessSector) {
            fetchOrders();
        }
    }, [businessSector]);

    useEffect(() => {
        const checkBusinessSector = async () => {
        try {
            const res = await fetch('/api/business/sector', {
                credentials: 'include'
            });
            
            if (res.ok) {
                const data = await res.json();
                setBusinessSector(data.sector);          
            } else {
                setBusinessSector(null);
            }
        } catch (error) {
            console.error('Business sector check failed:', error);
            setBusinessSector(null);
        } finally {
            // setLoading(false);
        }
        }

        if (user && user.role !== "SUPER_ADMIN") {
            checkBusinessSector();
        }
    }, [user]);

    const showSuccess = (message) => {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
                <p className="text-2xl font-semibold text-white">Loading orders...</p>
            </div>
        );
    }

    if (error && !showConfirmDialog) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
                <p className="text-xl text-red-300">Error: {error}</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
            <div id="page-content" className="max-w-7xl mx-auto px-8 py-6">
                <button
                    onClick={() => window.history.back()}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Orders
                </button>

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">Closed Orders</h1>
                        <p className="text-sm text-slate-300">
                            Total: {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                        </p>
                    </div>
                </div>

                {orders.length === 0 ? (
                    <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
                        <Archive className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-300 text-lg">No closed orders yet</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {orders.map((order) => {
                            const statusConfig = getStatusConfig(order.status);
                            return (
                                <div
                                    key={order.id}
                                    className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 transition group"
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="text-xl font-semibold text-white mb-1">
                                                {businessSector === "CATERING" ? order.tableName : order.items[0].displayName}{order.items.length > 1 ? " ..." : ""}
                                            </h3>
                                            {order.user && (
                                                <p className="text-sm text-slate-300 mb-1">
                                                    Handled by: {order.user.name} {order.user.surname}
                                                </p>
                                            )}
                                            <p className="text-sm text-slate-400 flex items-center">
                                                <span className="mr-1">⏱</span>
                                                {formatTimeAgo(order.createdAt)}
                                            </p>
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            {order.status && (
                                                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg mb-2 border ${statusConfig.border} ${statusConfig.bg} group-hover:scale-105 transition-transform`}>
                                                    <span className={statusConfig.text}>{statusConfig.icon}</span>
                                                    <span className={`text-sm font-medium ${statusConfig.text}`}>
                                                        {statusConfig.label}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="text-2xl font-bold text-white mb-2">
                                                {order.total.toFixed(2)} €
                                            </div>
                                            <div className="flex gap-2">
                                                {order.status === 'PAID' && (
                                                    <button
                                                        onClick={() => handleOrderClick(order.id)}
                                                        className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-200 rounded-xl text-sm font-semibold border border-red-500/20 transition-all flex items-center gap-2"
                                                    >
                                                        <RotateCcw className="w-4 h-4" />
                                                        Refund
                                                    </button>
                                                )}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const employeeArgument = businessSector === "BEAUTY" ? {employeeName: (order.employee.name + " " + order.employee.surname)} : {};
                                                        setOrderForReceipt({
                                                            tableName: order.tableName,
                                                            items: order.items,
                                                            total: order.total,
                                                            tip: order.payments?.[0]?.tip || 0,
                                                            paymentType: order.payments?.[0]?.paymentType || 'CASH',
                                                            createdAt: order.createdAt,
                                                            businessSector: businessSector,
                                                            ...employeeArgument
                                                        });
                                                        setShowReceipt(true);
                                                    }}
                                                    className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-sm font-semibold border border-white/20 transition-all flex items-center gap-2"
                                                >
                                                    <ReceiptText className="w-4 h-4" />
                                                    View Receipt
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Confirmation Dialog For Refund */}
                {showConfirmDialog && confirmAction && selectedOrder?.status === "PAID" && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                        <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                            <div className="flex items-center mb-4">
                                <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center mr-4 border border-orange-400/30">
                                    <AlertCircle className="w-6 h-6 text-orange-300" />
                                </div>
                                <h3 className="text-xl font-semibold text-white">
                                    {confirmAction.title}
                                </h3>
                            </div>
                            <p className="text-slate-200 mb-6 ml-16">
                                {confirmAction.message}
                            </p>
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={() => {
                                        setSelectedOrder(null);
                                        setShowConfirmDialog(false);
                                    }}
                                    className="px-5 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={confirmAction.onConfirm}
                                    disabled={actionLoading}
                                    className="px-5 py-2 font-semibold text-white transition rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50"
                                >
                                    {actionLoading ? confirmAction.confirmingText : confirmAction.confirmText}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* No Refund Dialog */}
                {showNoRefundDialog && selectedOrder && (selectedOrder.status === "REFUNDED" || selectedOrder.status === "CANCELLED") && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                        <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                            <div className="flex items-center mb-4">
                                <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center mr-4 border border-orange-400/30">
                                    <AlertCircle className="w-6 h-6 text-orange-300" />
                                </div>
                                <h3 className="text-xl font-semibold text-white">
                                    Order {capitalizeFirst(selectedOrder.status)}
                                </h3>
                            </div>
                            <p className="text-slate-200 mb-6 ml-16">
                                Order with status {capitalizeFirst(selectedOrder.status)} cannot be refunded.
                            </p>
                            <div className="flex justify-end">
                                <button
                                    onClick={() => {
                                        setSelectedOrder(null);
                                        setShowNoRefundDialog(false);
                                    }}
                                    className="px-5 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                                >
                                    Ok
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* No Refund for Business Owner Dialog */}
                {showNoRefundBusinessAdminDialog && user?.role === "BUSINESS_ADMIN" && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                        <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                            <div className="flex items-center mb-4">
                                <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center mr-4 border border-orange-400/30">
                                    <AlertCircle className="w-6 h-6 text-orange-300" />
                                </div>
                                <h3 className="text-xl font-semibold text-white">
                                    Order {capitalizeFirst(selectedOrder.status)}
                                </h3>
                            </div>

                            <p className="text-slate-200 mb-6 ml-16">
                                Orders cannot be refunded or manipulated by the business owner.
                            </p>

                            <div className="flex justify-end">
                                <button
                                    onClick={() => {
                                        setSelectedOrder(null);
                                        setShowNoRefundBusinessAdminDialog(false);
                                    }}
                                    className="px-5 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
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
                        <div className="bg-slate-700/95 backdrop-blur-md rounded-xl shadow-lg border border-green-500/40 p-4 flex items-center gap-3 min-w-[300px]">
                            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 border border-green-400/30">
                                <CheckCircle className="w-6 h-6 text-green-300" />
                            </div>
                            <p className="text-white font-medium flex-1">
                                {successMessage}
                            </p>
                            <button
                                onClick={() => setShowSuccessPopup(false)}
                                className="text-slate-400 hover:text-slate-200 transition"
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

            {showReceipt && orderForReceipt && (
                <ReceiptModal
                    order={orderForReceipt}
                    business={businessData}
                    onCancel={() => setShowReceipt(false)}
                />
            )}
        </div>
    );
}

export default ClosedOrdersPage;