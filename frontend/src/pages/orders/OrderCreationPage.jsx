// src/pages/orders/OrderCreationPage.jsx

import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { OrderVariationModal } from "../../components/orders/OrderVariationModal";
import { OrderPaymentModal } from "../../components/orders/OrderPaymentModal";

/**
 * Mock produktai pagal wireframe, kaip ir orders paskui pakeisti, kad juos gautume ir juos rodytu is database
 */
const MOCK_PRODUCTS = [
  {
    //cia kaip atrodytu produktas su variaciomis
    id: "prod-1",
    name: "Item 1 (with variations)",
    basePrice: 4.2,
    variationGroups: [
      {
        id: "gr-1",
        name: "Group Name 1",
        variations: [
          { id: "op-s", option: "Small", priceModifier: 0 },
          { id: "op-m", option: "Medium", priceModifier: 0.5 },
          { id: "op-l", option: "Large", priceModifier: 1.0 },
        ],
      },
      {
        id: "gr-2",
        name: "Group name 2",
        variations: [
          { id: "op-1", option: "1", priceModifier: 0 },
          { id: "op-2", option: "2", priceModifier: 0.4 },
          { id: "op-3", option: "3", priceModifier: 0.4 },
        ],
      },
    ],
  },
  {
    id: "prod-2",
    name: "Item 2",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-3",
    name: "Item 3",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-4",
    name: "Item 4",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-5",
    name: "Item 5",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-6",
    name: "Item 6",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-7",
    name: "Item 7",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-8",
    name: "Item 8",
    basePrice: 4.2,
    variationGroups: [],
  },
  {
    id: "prod-9",
    name: "Item 9",
    basePrice: 4.2,
    variationGroups: [],
  },
];

function OrderCreationPage({ user, setUser }) {
  const navigate = useNavigate();
  const location = useLocation();

  // jeigu paspaudi ant order, tada su orderId eina, jei ne, tai reiskia new order
  const editingOrderId = location.state?.orderId || null;

  // cia same, jeigu naujas padaro table 1, ten kazkaip nera jokio table pakeitimo, gal automatic maziausia free stala?
  const [tableName] = useState(location.state?.tableName || "Table 1");

  /**
   * order items, pradeda nuo tuscio, jei prideda, tai islieka
   *
   */
  const [orderItems, setOrderItems] = useState([]);
  const [variationProduct, setVariationProduct] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const total = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [orderItems]
  );

  const handleAddProduct = (product) => {
    if (product.variationGroups.length > 0) {
      setVariationProduct(product);
    } else {
      const unitPrice = product.basePrice;
      const newItem = {
        orderItemId: `oi-${Date.now()}-${Math.random()
          .toString(16)
          .slice(2)}`,
        orderId: editingOrderId,
        productId: product.id,
        productVariationId: null,
        discountId: null,
        amount: 1,
        unitPrice,
        totalPrice: unitPrice,
        isAltered: false,
        displayName: product.name,
      };
      setOrderItems((prev) => [...prev, newItem]);
    }
  };

  const handleConfirmVariations = (
    product,
    selectedVariationIds,
    selectedLabels,
    addedPrice
  ) => {
    const unitPrice = product.basePrice + addedPrice;
    const displayName = `${product.name} (${selectedLabels.join(", ")})`;

    const newItem = {
      orderItemId: crypto.randomUUID(), //cia kad atskirtu, jei pvz yra 5 order 2, tai istrintu butent ta kuri spaudi, o ne visus
      orderId: editingOrderId,
      productId: product.id,
      productVariationIds: selectedVariationIds, // visas masyvas su order variations, jei tuscias - neturi variantu
      discountId: null,
      amount: 1,
      unitPrice,
      totalPrice: unitPrice,
      isAltered: false,
      displayName,
    };

    setOrderItems((prev) => [...prev, newItem]);
    setVariationProduct(null);
  };

  const handleRemoveItem = (orderItemId) => {
    setOrderItems((prev) => prev.filter((i) => i.orderItemId !== orderItemId));
  };

  const handleCancelOrder = () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );
    if (!confirmed) return;

    /*
    * čia paskui reiks dar kad istrintu ta order is database,
    * dar yra bug kad jei sita paspaudi ir tada ta "<back", grazina i order create page, o turetu grazinti i main page
    */
    setOrderItems([]);
    navigate("/orders");
  };

  const handleOpenPayment = () => {
    if (!orderItems.length) return;
    setShowPaymentModal(true);
  };

  const handlePaymentConfirmed = (paymentPayload) => {
    const confirmed = window.confirm(
      "Are you sure you want to confirm this payment?"
    );
    if (!confirmed) return;

    setShowPaymentModal(false);
    setOrderItems([]);
    navigate("/orders");
  };

  const isCreateMode = !editingOrderId;

  return (
    <div className="h-screen flex flex-col">
      <BackButton />

      <div className="flex flex-1 px-6 pb-6 gap-6">
        <div className="flex-1 grid grid-cols-3 gap-4">
          {MOCK_PRODUCTS.map((product) => (
            <button
              key={product.id}
              className="bg-gray-200 hover:bg-gray-300 active:bg-gray-400 transition flex items-center justify-center text-lg font-semibold"
              onClick={() => handleAddProduct(product)}
            >
              {product.name}
            </button>
          ))}
        </div>

        <div className="w-80 bg-gray-200 flex flex-col">
          {/* tableName yra stalo pavadinimas */}
          <div className="px-4 py-3 font-semibold text-lg border-b border-gray-300 bg-gray-300">
            {tableName}
            {isCreateMode ? " (New order)" : ""}
          </div>

          <div className="flex-1 overflow-y-auto bg-gray-100">
            {orderItems.map((item) => (
              <div
                key={item.orderItemId}
                className="flex justify-between items-center px-4 py-2 bg-gray-900 text-white text-sm border-b border-gray-700"
              >
                <div className="flex items-center gap-2">
                  <button
                    className="text-red-400 hover:text-red-500 font-bold"
                    onClick={() => handleRemoveItem(item.orderItemId)}
                    aria-label="Remove item"
                  >
                    ✕
                  </button>
                  <span>{item.displayName}</span>
                </div>
                <span>{item.totalPrice.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="px-4 py-3 bg-gray-300 flex justify-between items-center border-t border-gray-400">
            <span className="font-semibold">Total:</span>
            <span className="font-semibold">{total.toFixed(2)}</span>
          </div>

          <div className="px-4 py-4 flex justify-between gap-3 bg-gray-200">
            <button
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-md border border-black"
              onClick={handleCancelOrder}
            >
              Cancel
            </button>
            <button
              className={`flex-1 font-semibold py-2 rounded-md border border-black ${
                orderItems.length
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-green-300 text-gray-600 cursor-not-allowed"
              }`}
              onClick={handleOpenPayment}
              disabled={!orderItems.length}
            >
              Pay
            </button>
          </div>
        </div>
      </div>

      {variationProduct && (
        <OrderVariationModal
          product={variationProduct}
          onCancel={() => setVariationProduct(null)}
          onConfirm={handleConfirmVariations}
        />
      )}

      {showPaymentModal && (
        <OrderPaymentModal
          tableName={tableName}
          items={orderItems}
          total={total}
          onCancel={() => setShowPaymentModal(false)}
          onConfirm={handlePaymentConfirmed}
        />
      )}
    </div>
  );
}

export default OrderCreationPage;
