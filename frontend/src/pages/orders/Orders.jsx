import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { OrderListCard } from "../../components/OrderListCard";
import { ArrowLeft, Plus, ShoppingCart, Archive } from "lucide-react";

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

function OrderMainPage({ user }) {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const[businessSector, setBusinessSector] = useState(null);

  const handleOpenOrder = (orderId) => {
    navigate(`/orders/${orderId}`);
  };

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

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await fetch("/api/orders?status=IN_PROGRESS", {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch orders");
        }

      const mapped = (data.orders || []).map((o) => ({
        id: o.id,
        tableName: o.place?.placeName || "Table",
        total: parseFloat(o.price),
        createdAt: o.dateTime,
        items: o.items,
        employee: o.employee,
      }));

        setOrders(mapped);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if(businessSector) {
      fetchOrders();
    }
  }, [businessSector]);

  const totalActive = orders.length;

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen text-2xl font-semibold">
        Loading orders...
      </div>
    );
  if (error) return <p>Error: {error}</p>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
      <div className="max-w-7xl mx-auto px-8 py-6">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate("/")}
            className="flex items-center text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Dashboard
          </button>
          <button
            onClick={() => navigate("/orders/closed")}
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold px-6 py-2.5 rounded-lg transition"
          >
            <Archive className="w-5 h-5" />
            Closed Orders
          </button>
        </div>
  
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Active Orders</h1>
            <p className="text-sm text-slate-300">
              Total: {orders.length} {orders.length === 1 ? 'order' : 'orders'}
            </p>
          </div>
          {user?.role !== "BUSINESS_ADMIN" && ( 
            <button
              onClick={() => navigate("/orders/create")}
              className="flex items-center gap-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold px-6 py-2.5 rounded-lg transition"
            >
              <Plus className="w-5 h-5" />
              Create New Order
            </button>
          )}
        </div>
  
        {orders.length === 0 ? (
          <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
            <ShoppingCart className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-300 text-lg">No active orders</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                onClick={user?.role === "BUSINESS_ADMIN" ? undefined : () => handleOpenOrder(order.id)}
                className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 cursor-pointer hover:bg-slate-600/20 transition"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-1">
                      {businessSector === "CATERING" ? order.tableName : order.items[0].product.name}{order.items.length > 1 ? " ..." : ""}
                    </h3>
                    {order.employee && (
                      <p className="text-sm text-slate-300 mb-1">
                        Handled by: {order.employee.name} {order.employee.surname}
                      </p>
                    )}
                    <p className="text-sm text-slate-400 flex items-center">
                      <span className="mr-1">⏱</span>
                      {formatTimeAgo(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-white">
                      {order.total.toFixed(2)} €
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
export default OrderMainPage;
