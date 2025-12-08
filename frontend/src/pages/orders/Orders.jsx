import { useNavigate } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { OrderListCard } from "../../components/OrderListCard";


//dabar tokie tsg mock orderiai, paskui pakeisti, kad gautume per koki api gal

const ACTIVE_ORDERS = [
  {
    id: "order-1",
    tableName: "Table 5",
    total: 16.8,          
    placedAt: Date.now() / 1000 - 5 * 60,
  },
  {
    id: "order-2",
    tableName: "Table 2",
    total: 23.9,
        placedAt: Date.now() / 1000 - 9 * 60
  },
  {
    id: "order-3",
    tableName: "Table 7",
    total: 13.7,
    placedAt: Date.now() / 1000 - 15 * 60,
  },
  {
    id: "order-4",
    tableName: "Table 4",
    total: 97.3,
    placedAt: Date.now() / 1000 - 20 * 60,
  },
];

function OrderMainPage({ user }) {
  const navigate = useNavigate();

  const handleOpenOrder = (orderId) => {
    // dabar viska atidaro create screen, tipo tuscia order, kai pakeisime database, tada cia pakeisti, kad atidarytu ir pagal orders
    navigate("/orders/create", { state: { orderId } });
  };

  const totalActive = ACTIVE_ORDERS.length;

  return (
    <div>
      <BackButton />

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

      {ACTIVE_ORDERS.map((order) => (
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
