// src/pages/orders/OrderCreationPage.jsx

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { OrderVariationModal } from "../../components/orders/OrderVariationModal";
import { OrderPaymentModal } from "../../components/orders/OrderPaymentModal";

function OrderCreationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: routeOrderId } = useParams();

  const editingOrderId = routeOrderId || null;
  const isCreateMode = !editingOrderId;
  const cameFromOrders = location.state?.from === "/orders";

  const [tableName, setTableName] = useState(
    location.state?.tableName || "Table"
  );

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState(null);

  const [orderItems, setOrderItems] = useState([]);
  const [discounts, setDiscounts] = useState([]);

  const [orderLoading, setOrderLoading] = useState(
    editingOrderId ? true : false
  );
  const [orderError, setOrderError] = useState(null);

  const [places, setPlaces] = useState([]);
  const [placesLoading, setPlacesLoading] = useState(true);
  const [placesError, setPlacesError] = useState(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [noFreePlace, setNoFreePlace] = useState(false);

  const [variationProduct, setVariationProduct] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const total = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [orderItems]
  );

  const currentPlaceName = useMemo(() => {
    const found = places.find((p) => p.id === selectedPlaceId);
    if (found) return found.placeName;
    return tableName || "Table";
  }, [places, selectedPlaceId, tableName]);

  const buildItemsPayload = () =>
    orderItems.map((i) => ({
      productId: i.productId,
      productVariationIds: i.productVariationIds || [],
      amount: i.amount ?? 1,
      price: i.unitPrice,
      discountId: i.discountId || null,
    }));

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products?status=AVAILABLE", {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch products");
        }

        setProducts(data.products || []);
      } catch (err) {
        console.error(err);
        setProductsError(err.message);
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchPlaces = async () => {
      try {
        const res = await fetch("/api/places", {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch places");
        }

        setPlaces(data.places || []);
      } catch (err) {
        console.error(err);
        setPlacesError(err.message);
      } finally {
        setPlacesLoading(false);
      }
    };

    fetchPlaces();
  }, []);

  useEffect(() => {
    const fetchDiscounts = async () => {
      try {
        const res = await fetch("/api/discounts/active", {
          credentials: "include",
        });
        const data = await res.json();
        if (res.ok) {
          setDiscounts(data.discounts || []);
        }
      } catch (e) {
        console.error("Failed to fetch discounts", e);
      }
    };

    fetchDiscounts();
  }, []);

  //new order - first free place
  useEffect(() => {
    if (!isCreateMode) return; //for created orders table change is impossible

    const fetchNextFree = async () => {
      try {
        const res = await fetch("/api/places/next-free", {
          credentials: "include",
        });
        const data = await res.json();

        if (res.status === 404) {
          setNoFreePlace(true);
          return;
        }

        if (!res.ok) {
          console.warn(data.error || "Failed to fetch next free place");
          const free = (places || []).find((p) => !p.isOccupied);
          if (free) {
            setSelectedPlaceId(free.id);
            setTableName(free.placeName);
          }
          return;
        }

        setSelectedPlaceId(data.place.id);
        if (data.place.placeName) {
          setTableName(data.place.placeName);
        }
      } catch (err) {
        console.error(err);
        const free = (places || []).find((p) => !p.isOccupied);
        if (free) {
          setSelectedPlaceId(free.id);
          setTableName(free.placeName);
        }
      }
    };

    fetchNextFree();
  }, [isCreateMode, places]);

  useEffect(() => {
    if (!editingOrderId) return;

    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${editingOrderId}`, {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch order");
        }

        const order = data.order;

        if (order.placeId) {
          setSelectedPlaceId(order.placeId);
        }
        if (order.place?.placeName) {
          setTableName(order.place.placeName);
        }

        const mappedItems =
          order.items?.map((i) => {
            const unitPrice = Number(i.price);
            const amount = i.amount ?? 1;
            const variations = i.variations || [];
            const variationLabels = variations.map((v) => v.option);
            const displayName = variationLabels.length
              ? `${i.product.name} (${variationLabels.join(", ")})`
              : i.product.name;

            return {
              orderItemId: i.id,
              orderId: order.id,
              productId: i.productId,
              productVariationIds: variations.map((v) => v.id),
              discountId: i.discountId || null,
              amount,
              unitPrice,
              totalPrice: unitPrice * amount,
              isAltered: false,
              displayName,
            };
          }) || [];

        setOrderItems(mappedItems);
      } catch (err) {
        console.error(err);
        setOrderError(err.message);
      } finally {
        setOrderLoading(false);
      }
    };

    fetchOrder();
  }, [editingOrderId]);

  function getBestOrderDiscount(discounts) {
    const orderDiscounts = (discounts || []).filter(
        (d) => d.individualItemDiscount === false
    );

    if (!orderDiscounts.length) return null;

    return orderDiscounts.reduce((best, current) =>
        current.amount > best.amount ? current : best
    );
  }

  function getDiscountForProduct(discounts, productId) {
    const list = discounts || [];

    // 1) product-specific discount
    const itemDiscount = list.find(
        (d) =>
            d.individualItemDiscount === true &&
            (
                d.products?.some((p) => p.id === productId) ||
                d.productIds?.includes(productId)
            )
    );

    if (itemDiscount) return itemDiscount;

    // 2) BEST order-wide discount
    return getBestOrderDiscount(list);
  }

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function applySingleDiscount(price, discount) {
    if (!discount) return { finalPrice: round2(price), discountId: null };

    let finalPrice = price;

    if (discount.percentDiscount) {
      finalPrice = finalPrice * (1 - discount.amount / 100);
    } else {
      finalPrice = Math.max(0, finalPrice - discount.amount);
    }

    return { finalPrice: round2(finalPrice), discountId: discount.id };
  }

  function getDiscountLabelById(discounts, id) {
    const d = (discounts || []).find((x) => x.id === id);
    if (!d) return null;
    return d.percentDiscount ? `-${d.amount}%` : `-${Number(d.amount).toFixed(2)}€`;
  }


  const handleAddProduct = (product) => {
    if (product.variationGroups && product.variationGroups.length > 0) {
      setVariationProduct(product);
      return;
    }

    const base = Number(product.priceWithTax);

    const discount = getDiscountForProduct(discounts, product.id);
    const { finalPrice, discountId } = applySingleDiscount(base, discount);

    const unitPrice = finalPrice;

    const newItem = {
      orderItemId: `oi-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      orderId: editingOrderId || null,
      productId: product.id,
      productVariationIds: [],
      discountId,
      amount: 1,
      unitPrice,
      totalPrice: unitPrice,
      isAltered: false,
      displayName: product.name,
    };

    setOrderItems((prev) => [...prev, newItem]);
  };

  const handleConfirmVariations = (
      product,
      selectedVariationIds,
      selectedLabels,
      addedPrice
  ) => {
    const basePrice = Number(product.price ?? product.basePrice ?? 0);
    const extra = Number(addedPrice || 0);
    const taxPct = Number(product.tax.value);

    const baseWithTax = (basePrice + extra) * (1 + taxPct / 100);

    const discount = getDiscountForProduct(discounts, product.id);
    const { finalPrice, discountId } = applySingleDiscount(baseWithTax, discount);

    const unitPrice = finalPrice;
    const displayName = `${product.name} (${selectedLabels.join(", ")})`;

    const newItem = {
      orderItemId:
          typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `oi-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      orderId: editingOrderId || null,
      productId: product.id,
      productVariationIds: selectedVariationIds,
      discountId,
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


  const handleCancelOrder = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );
    if (!confirmed) return;

    try {
      if (!isCreateMode) {
        const res = await fetch(`/api/orders/${editingOrderId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ status: "CANCELLED" }),
        });

        const data = await res.json();
        if (!res.ok) {
          alert(data.error || "Failed to cancel order");
          return;
        }
      }
    } catch (err) {
      console.error("Error cancelling order:", err);
    } finally {
      setOrderItems([]);
      navigate("/orders");
    }
  };

  const handleBack = async () => {
    const goBack = () => {
      if (cameFromOrders) {
        navigate("/");
      } else {
        navigate(-1);
      }
    };

    if (!selectedPlaceId) {
      goBack();
      return;
    }

    const itemsPayload = buildItemsPayload();

    const payload = {
      items: itemsPayload,
      status: "IN_PROGRESS",
      placeId: selectedPlaceId,
    };

    try {
      let res;
      if (isCreateMode) {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`/api/orders/${editingOrderId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to save order");
        return;
      }
    } catch (err) {
      console.error("Error saving order on back:", err);
    } finally {
      setOrderItems([]);
      goBack();
    }
  };

  const handleOpenPayment = () => {
    if (!orderItems.length) return;
    if (!selectedPlaceId) {
      alert("No place selected.");
      return;
    }
    setShowPaymentModal(true);
  };


  const handlePaymentConfirmed = async (paymentPayload) => {
    // Only show confirmation popup for non-card payments
    if (paymentPayload.paymentType !== "CARD") {
      const confirmed = window.confirm(
        "Are you sure you want to confirm this payment?"
      );
      if (!confirmed) return;
    }
  
    if (!selectedPlaceId) {
      alert("No place selected.");
      return;
    }
  
    const itemsPayload = buildItemsPayload();
  
    const payload = {
      items: itemsPayload,
      status: "PAID",
      placeId: selectedPlaceId,
      payment: {
        paymentType: paymentPayload.paymentType,
        tip: paymentPayload.tip,
        total,
      },
    };
  
    try {
      let res;
      if (isCreateMode) {
        res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`/api/orders/${editingOrderId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
      }
  
      const data = await res.json();
  
      if (!res.ok) {
        alert(data.error || "Failed to save order");
        return;
      }
  
      setShowPaymentModal(false);
      setOrderItems([]);
      navigate("/orders");
    } catch (err) {
      console.error("Error confirming payment:", err);
    }
  };

  if (productsLoading || orderLoading || placesLoading) {
    return (
      <div className="flex items-center justify-center h-screen text-2xl font-semibold">
        Loading...
      </div>
    );
  }

  if (productsError) {
    return <p>Error loading products: {productsError}</p>;
  }

  if (orderError) {
    return <p>Error loading order: {orderError}</p>;
  }

  if (placesError) {
    return <p>Error loading places: {placesError}</p>;
  }

  //no free tables - screen that says that
  if (isCreateMode && noFreePlace) {
    return (
      <div className="h-screen flex flex-col">
        <BackButton onClick={handleBack} />

        <div className="flex-1 flex items-center justify-center px-6">
          <div className="bg-gray-100 border border-gray-300 rounded-xl px-6 py-4 max-w-md text-center">
            <p className="font-semibold mb-2">All tables are taken.</p>
            <p className="text-sm text-gray-700">
              Finish an order to create a new one.
            </p>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="h-screen flex flex-col">
      <BackButton onClick={handleBack} />

      <div className="flex flex-1 px-6 pb-6 gap-6">
        <div className="flex-1 grid grid-cols-3 gap-4">
          {products.map((product) => (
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

          <div className="px-4 py-3 font-semibold text-lg border-b border-gray-300 bg-gray-300">
            {currentPlaceName}
            {isCreateMode ? " (New order)" : ""}
          </div>

          <div className="px-4 py-2 bg-gray-200 border-b border-gray-300">
            <label className="block text-sm font-semibold mb-1">
              Place / Table:
              {!isCreateMode && (
                <span className="ml-1 text-xs text-gray-600">
                  (cannot change for existing orders)
                </span>
              )}
            </label>
            <select
              className="w-full px-2 py-1 border border-gray-400 rounded-md text-sm"
              value={selectedPlaceId || ""}
              onChange={(e) =>
                setSelectedPlaceId(
                  e.target.value === "" ? null : e.target.value
                )
              }
              disabled={!isCreateMode}  //galima keisti stala tika ant create order
            >
              <option value="" disabled>
                Select place...
              </option>
              {places.map((p) => (
                <option
                  key={p.id}
                  value={p.id}
                  disabled={isCreateMode && p.isOccupied}
                >
                  {p.placeName}
                  {isCreateMode && p.isOccupied ? " (in use)" : ` (${p.type})`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto bg-gray-100">
            {orderItems.map((item) => (
              <div
                key={item.orderItemId}
                className="flex items-center px-4 py-2 bg-gray-900 text-white text-sm border-b border-gray-700"
              >
                {/* LEFT SIDE: remove + name + discount */}
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <button
                      className="text-red-400 hover:text-red-500 font-bold flex-shrink-0 mt-0.5"
                      onClick={() => handleRemoveItem(item.orderItemId)}
                      aria-label="Remove item"
                  >
                    ✕
                  </button>
                  
                  <div className="leading-snug break-words">
                    <span className="align-middle">
                      {item.displayName}
                    </span>
                    
                    {' '}
                    
                    {item.discountId && (
                        <span className="inline-block align-middle text-xs px-2 py-0.5 ml-1 rounded-full bg-green-700 text-white whitespace-nowrap">
                          {getDiscountLabelById(discounts, item.discountId)}
                        </span>
                    )}

                  </div>
                </div>

                {/* RIGHT SIDE: price, always aligned */}
                <div className="ml-4 font-semibold whitespace-nowrap flex-shrink-0">
                  {item.totalPrice.toFixed(2)} €
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 py-3 bg-gray-300 flex justify-between items-center border-t border-gray-400">
            <span className="font-semibold">Total:</span>
            <span className="font-semibold">{total.toFixed(2)} €</span>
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
                orderItems.length && selectedPlaceId
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-green-300 text-gray-600 cursor-not-allowed"
              }`}
              onClick={handleOpenPayment}
              disabled={!orderItems.length || !selectedPlaceId}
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
              tableName={currentPlaceName}
              items={orderItems}
              total={total}
              discounts={discounts}
              onCancel={() => setShowPaymentModal(false)}
              onConfirm={handlePaymentConfirmed}
          />
      )}
    </div>
  );
}

export default OrderCreationPage;
