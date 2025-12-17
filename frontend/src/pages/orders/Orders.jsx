import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { OrderListCard } from "../../components/OrderListCard";

function OrderMainPage() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleOpenOrder = (orderId) => {
    navigate(`/orders/${orderId}`);
  };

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
      }));

        setOrders(mapped);
      } catch (err) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const totalActive = orders.length;

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen text-2xl font-semibold">
        Loading orders...
      </div>
    );
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <div className="flex justify-between items-center p-5 pr-10 pl-0">
        <BackButton to="/" /> {/* To make it go to main page */}
        <button
          onClick={() => navigate("/orders/closed")}
          className="bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 text-white font-semibold px-6 py-2 rounded-full transition cursor-pointer"
        >
          Closed orders
        </button>
      </div>

      <div className="flex justify-between items-center p-4 px-10">
        <div>Active Orders</div>
        <div>Total: {totalActive}</div>
        <button
          onClick={() => navigate("/orders/create")}
          className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition cursor-pointer"
        >
          Create New Order
        </button>
      </div>

      {orders.map((order) => (
        <OrderListCard
          key={order.id}
          order={order}
          onClick={handleOpenOrder}
        />
      ))}
    </div>
  );
}

export default OrderMainPage;
