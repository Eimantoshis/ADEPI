import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, X } from "lucide-react";
import { OrderVariationModal } from "../../components/orders/OrderVariationModal";
import { OrderPaymentModal } from "../../components/orders/OrderPaymentModal";
import { useStripe } from "@stripe/react-stripe-js";
import { ReceiptModal } from "../../components/orders/ReceiptModal";
import { SplitBillModal } from "../../components/orders/SplitBillModal";

function OrderCreationPage({ user }) {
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
  const [showConfirmPayment, setShowConfirmPayment] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const stripe = useStripe();
  const [paymentMessage, setPaymentMessage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSplitModal, setShowSplitModal] = useState(false);

  const [showReceipt, setShowReceipt] = useState(false);
  const [finalOrderForReceipt, setFinalOrderForReceipt] = useState(null);
  const [businessData, setBusinessData] = useState(null);

  const [businessSector, setBusinessSector] = useState(null);

  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  const [paymentState, setPaymentState] = useState({
    paidAmount: undefined,
    tip: undefined,
    paymentType: undefined,
  });

  const total = useMemo(
    () => orderItems.reduce((sum, item) => sum + item.totalPrice, 0),
    [orderItems]
  );

  const currentPlaceName = useMemo(() => {
    const found = places.find((p) => p.id === selectedPlaceId);
    if (found) return found.placeName;
    return tableName || "Table";
  }, [places, selectedPlaceId, tableName]);

  const currentEmployeeName = useMemo(() => {
    const found = employees.find((emp) => emp.id === selectedEmployeeId);
    if (found) return (found.name + " " + found.surname);
    return "Employee";
  }, [selectedEmployeeId, employees]);

  const buildItemsPayload = (itemsSource = orderItems) =>
    itemsSource.map((i) => ({
      productId: i.productId,
      productVariationIds: i.productVariationIds || [],
      amount: i.amount ?? 1,
      price: i.unitPrice,
      discountId: i.discountId || null,
    }));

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

    if (businessSector && businessSector === "CATERING") {
      fetchPlaces();
    } else if (businessSector) {
      setPlacesLoading(false);
    }
  }, [businessSector]);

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

  useEffect(() => {
    if (!isCreateMode) return;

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

    if (businessSector && businessSector === "CATERING") fetchNextFree();
  }, [isCreateMode, places, businessSector]);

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
        if (order.employeeId) {
          setSelectedEmployeeId(order.employeeId);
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
              taxRate: Number(i.product.tax?.value || 0),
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

  const fetchEmployees = async () => {
    try {
      const res = await fetch(`/api/business/${user.employerBusiness.id}/users`, {
          credentials: 'include'
      });
      
      if (!res.ok) {
          throw new Error("Failed to fetch business's employees");
      }
      
      const data = await res.json();
      setEmployees(data.users || []);
    } catch (error) {
      console.error("Error fetching business's employees:", error);
      showValidationPopup(
          "Failed to Load Business's employees",
          "Could not load business's employees. Please refresh the page and try again.",
          "error"
      );
    }
  };

  useEffect(() => {
    if (businessSector && businessSector === "BEAUTY") fetchEmployees();
  }, [businessSector]);

  function getBestOrderDiscount(discounts) {
    const orderDiscounts = (discounts || []).filter(
      (d) => d.individualItemDiscount === false
    );

    if (!orderDiscounts.length) return null;

    return orderDiscounts.reduce((best, current) =>
      Number(current.amount) > Number(best.amount) ? current : best
    );
  }

  function getDiscountForProduct(discounts, productId) {
    const list = discounts || [];

    const itemDiscount = list.find(
      (d) =>
        d.individualItemDiscount === true &&
        (
          d.products?.some((p) => p.id === productId) ||
          d.productIds?.includes(productId)
        )
    );

    if (itemDiscount) return itemDiscount;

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
    return d.percentDiscount ? `-${Number(d.amount)}%` : `-${Number(d.amount).toFixed(2)}€`;
  }

  const handleAddProduct = (product) => {
    if (product.variationGroups && product.variationGroups.length > 0) {
      const sortedProduct = {
        ...product,
        variationGroups: product.variationGroups.map(group => ({
          ...group,
          variations: [...group.variations].sort(
            (a, b) => a.priceModifier - b.priceModifier
          )
        }))
      };
      setVariationProduct(sortedProduct);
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
      taxRate: Number(product.tax?.value || 0),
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
      taxRate: Number(product.tax?.value || 0),
    };

    setOrderItems((prev) => [...prev, newItem]);
    setVariationProduct(null);
  };

  const handleRemoveItem = (orderItemId) => {
    setOrderItems((prev) => prev.filter((i) => i.orderItemId !== orderItemId));
  };

  const handleCancelOrder = () => {
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async () => {
    setCancelling(true);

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
          setCancelling(false);
          return;
        }
      }
    } catch (err) {
      console.error("Error cancelling order:", err);
      alert("An error occurred while cancelling the order");
      setCancelling(false);
      return;
    } finally {
      setCancelling(false);
      setShowCancelModal(false);
      setOrderItems([]);
      navigate("/orders");
    }
  };

  const handleCancelModalClose = () => {
    if (!cancelling) {
      setShowCancelModal(false);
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

    // If no items or no place selected, just go back without saving
    if (!orderItems.length || (businessSector === "CATERING" ? !selectedPlaceId : !selectedEmployeeId)) {
      goBack();
      return;
    }

    const itemsPayload = buildItemsPayload();

    const payload = {
      items: itemsPayload,
      status: "IN_PROGRESS",
      placeId: selectedPlaceId,
      employeeId: selectedEmployeeId,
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

  const handleOpenSplitModal = () => {
    if (orderItems.length < 2) {
      alert("Need at least 2 items to split.");
      return;
    }
    setShowSplitModal(true);
  };

  const handleConfirmSplit = async (groups) => {
    // Filter out empty groups to avoid API errors and data loss
    const validGroups = groups.filter(g => g.length > 0);

    if (validGroups.length === 0) {
      setShowSplitModal(false);
      return;
    }

    // Logic:
    // If Creating new order: All groups become new orders.
    // If Editing existing: First group updates existing order, rest become new orders.

    const createOrder = async (items) => {
      const payload = {
        items: buildItemsPayload(items),
        status: "IN_PROGRESS",
        placeId: selectedPlaceId,
        employeeId: selectedEmployeeId,
      };
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create split order");
      }
      return res.json();
    };

    const updateOrder = async (orderId, items) => {
      const payload = {
        items: buildItemsPayload(items),
        status: "IN_PROGRESS",
        placeId: selectedPlaceId,
        employeeId: selectedEmployeeId,
      };
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update split order");
      }
      return res.json();
    };

    try {
      setOrderLoading(true);
      const promises = [];

      validGroups.forEach((groupItems, index) => {
        if (!isCreateMode && index === 0) {
          // Update existing
          promises.push(updateOrder(editingOrderId, groupItems));
        } else {
          // Create new
          promises.push(createOrder(groupItems));
        }
      });

      await Promise.all(promises);

      setShowSplitModal(false);
      navigate("/orders");
    } catch (err) {
      console.error("Split order error:", err);
      alert(err.message);
    } finally {
      setOrderLoading(false);
    }
  };

  const handleOpenPayment = () => {
    if (!orderItems.length) return;
    if (businessSector === "CATERING" && !selectedPlaceId) {
      alert("No place selected.");
      return;
    }
    if (businessSector === "BEAUTY" && !selectedEmployeeId) {
      alert("No employee selected.");
      return;
    }
    setShowPaymentModal(true);
  };

  const handlePaymentConfirmed = async (paymentPayload) => {
    setPendingPayment(paymentPayload);
    setShowPaymentModal(false);
    setShowConfirmPayment(true);
  };

  const confirmPaymentAction = async () => {
    if (businessSector === "CATERING" && !selectedPlaceId) {
      alert("No place selected.");
      return;
    }
    if (businessSector === "BEAUTY" && !selectedEmployeeId) {
      alert("No employee selected.");
      return;
    }

    if (!pendingPayment) return;

    setIsProcessing(true);
    setPaymentMessage(null);

    let paymentId = null;

    try {
      if (pendingPayment.paymentType === "CARD") {
        const res = await fetch("/api/payments/create-payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            amount: Math.round((total + pendingPayment.tip) * 100), 
            currency: "eur" 
          }),
        });
        const data = await res.json();

        const { error, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret, {
          payment_method: pendingPayment.paymentMethodId,
        });

        if (error) {
          setPaymentMessage(error.message);
          setIsProcessing(false);
          return;
        }

        if (paymentIntent.status === "succeeded") {
          paymentId = paymentIntent.id;
        } else {
          setPaymentMessage("Payment was not successful.");
          setIsProcessing(false);
          return;
        }
      }

      const itemsPayload = buildItemsPayload();
      const payload = {
        items: itemsPayload,
        status: "PAID",
        placeId: selectedPlaceId,
        employeeId: selectedEmployeeId,
        payment: {
          paymentType: pendingPayment.paymentType,
          tip: pendingPayment.tip,
          total: total + pendingPayment.tip,
          paymentId,
        },
      };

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
        setPaymentMessage(data.error || "Failed to save order");
        setIsProcessing(false);
        return;
      }

      setOrderItems([]);

      setFinalOrderForReceipt({
        tableName: currentPlaceName,
        items: orderItems,
        total: total,
        tip: pendingPayment.tip,
        paymentType: pendingPayment.paymentType,
        serviceCharge: total * 0.10,
        businessSector: businessSector,
        employeeName: currentEmployeeName
      });
      setShowConfirmPayment(false);
      setShowReceipt(true);

      setOrderItems([]);
      setPendingPayment(null);

      setPaymentState({
        paidAmount: undefined,
        tip: undefined,
        paymentType: undefined,
      });
    } catch (err) {
      console.error("Error confirming payment:", err);
      setPaymentMessage("An error occurred. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (productsLoading || orderLoading || placesLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
        <p className="text-slate-300 text-xl">Loading...</p>
      </div>
    );
  }

  if (productsError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
        <p className="text-red-400">Error loading products: {productsError}</p>
      </div>
    );
  }

  if (orderError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
        <p className="text-red-400">Error loading order: {orderError}</p>
      </div>
    );
  }

  if (placesError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
        <p className="text-red-400">Error loading places: {placesError}</p>
      </div>
    );
  }

  if (isCreateMode && noFreePlace) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
        <div className="max-w-6xl mx-auto px-8 py-6">
          <button
            onClick={handleBack}
            className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </button>

          <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 200px)' }}>
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-8 py-6 max-w-md text-center">
              <p className="text-white font-semibold text-lg mb-2">All tables are taken.</p>
              <p className="text-slate-300">Finish an order to create a new one.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
      <div className="max-w-full mx-auto px-8 py-6">
        <button
          onClick={handleBack}
          className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back
        </button>

        <div className="flex gap-6" style={{ height: 'calc(100vh - 150px)' }}>
          {/* Products Grid */}
          <div className="flex-1 grid grid-cols-3 gap-4 overflow-y-auto pr-2">
            {products.map((product) => (
              <button
                key={product.id}
                className="bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 rounded-xl p-6 transition-all flex items-center justify-center text-white font-semibold text-lg"
                onClick={() => handleAddProduct(product)}
              >
                {product.name}
              </button>
            ))}
          </div>

          {/* Order Summary Panel */}
          <div className="w-96 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-6 py-4 bg-white/10 border-b border-white/10">
              <h2 className="font-bold text-xl text-white">
                {businessSector === "CATERING" ? currentPlaceName : "Visit"}
                {isCreateMode && businessSector === "CATERING" && <span className="text-slate-300 text-sm ml-2">(New order)</span>}
              </h2>
            </div>

            {/* Place Selector */}
            <div className="px-6 py-4 border-b border-white/10">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                { businessSector === "CATERING" ? "Place / Table:" : "Employee:"}
                {!isCreateMode && (
                  <span className="ml-1 text-xs text-slate-400">
                    (cannot change)
                  </span>
                )}
              </label>
              <select
                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 disabled:opacity-50"
                value={businessSector === "CATERING" ? (selectedPlaceId || "") : (selectedEmployeeId || "")}
                onChange={(e) => businessSector === "CATERING" ?
                  setSelectedPlaceId(
                    e.target.value === "" ? null : e.target.value
                  )
                  :
                  setSelectedEmployeeId(
                    e.target.value === "" ? null : e.target.value
                  )
                }
                disabled={!isCreateMode}
              >
                <option value="" disabled>
                  { businessSector === "CATERING" ? "Select place..." : "Select employee..."}
                </option>
                {businessSector === "CATERING" ? places.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    disabled={isCreateMode && p.isOccupied}
                  >
                    {p.placeName}
                    {isCreateMode && p.isOccupied ? " (in use)" : ` (${p.type})`}
                  </option>
                )) : employees.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                    disabled={
                      orderItems.length > 0 && !orderItems.every((item) => employee.products.some((product) => product.id === item?.productId))
                    }
                  >
                    {employee.name} {employee.surname}
                    {orderItems.length > 0 && !orderItems.every((item) => employee.products.some((product) => product.id === item?.productId)) ? " (does not provide)" : ``}
                  </option>
                ))}
              </select>
            </div>

            {/* Items List */}
            <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-corner]:bg-transparent">
              {orderItems.map((item) => (
                <div
                  key={item.orderItemId}
                  className="flex items-start px-6 py-3 border-b border-white/10 hover:bg-white/5 transition"
                >
                  <button
                    className="text-red-400 hover:text-red-300 font-bold flex-shrink-0 mt-1 mr-3"
                    onClick={() => handleRemoveItem(item.orderItemId)}
                    aria-label="Remove item"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm break-words">
                      {item.displayName}
                    </div>
                    {item.discountId && (
                      <span className="inline-block text-xs px-2 py-0.5 mt-1 rounded-full bg-green-500/20 text-green-300 border border-green-400/30">
                        {getDiscountLabelById(discounts, item.discountId)}
                      </span>
                    )}
                  </div>

                  <div className="ml-4 font-semibold text-white whitespace-nowrap flex-shrink-0">
                    {item.totalPrice.toFixed(2)} €
                  </div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="px-6 py-4 bg-white/10 border-t border-white/10">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-white text-lg">Total:</span>
                <span className="font-bold text-white text-xl">{total.toFixed(2)} €</span>
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 flex gap-3 border-t border-white/10">
              <button
                className="flex-1 bg-red-500/80 hover:bg-red-600 text-white font-semibold py-3 rounded-lg transition"
                onClick={handleCancelOrder}
              >
                Cancel
              </button>
              <button
                className={`flex-1 font-semibold py-3 rounded-lg transition ${orderItems.length >= 2
                  ? "bg-blue-600/80 hover:bg-blue-700 text-white"
                  : "bg-blue-500/30 text-slate-400 cursor-not-allowed"
                  }`}
                onClick={handleOpenSplitModal}
                disabled={orderItems.length < 2}
              >
                Split Bill
              </button>
              <button
                className={`flex-1 font-semibold py-3 rounded-lg transition ${orderItems.length && (businessSector === "CATERING" ? selectedPlaceId : selectedEmployeeId)
                  ? "bg-green-600 hover:bg-green-700 text-white"
                  : "bg-green-500/30 text-slate-400 cursor-not-allowed"
                  }`}
                onClick={handleOpenPayment}
                disabled={!orderItems.length || (businessSector === "CATERING" ? !selectedPlaceId : !selectedEmployeeId)}
              >
                Pay
              </button>
            </div>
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
          businessSector={businessSector}
          tableName={currentPlaceName}
          items={orderItems}
          total={total}
          discounts={discounts}
          initialPaidAmount={paymentState.paidAmount}
          initialTip={paymentState.tip}
          initialPaymentType={paymentState.paymentType}
          onStateChange={setPaymentState}
          onCancel={() => setShowPaymentModal(false)}
          onConfirm={handlePaymentConfirmed}
        />
      )}

      {/* Confirm Payment Dialog */}
      {showConfirmPayment && pendingPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
            <h3 className="text-xl font-semibold text-white mb-4">
              Confirm Payment
            </h3>

            <div className="bg-white/10 rounded-lg p-4 mb-6 space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>{businessSector === "CATERING" ? "Table:" : "Employee:"}</span>
                <span className="text-white font-medium">{businessSector === "CATERING" ? currentPlaceName : currentEmployeeName}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Total:</span>
                <span className="text-white font-medium">{total.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Tip:</span>
                <span className="text-white font-medium">{pendingPayment.tip.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Payment Type:</span>
                <span className="text-white font-medium">{pendingPayment.paymentType}</span>
              </div>
              <div className="border-t border-white/20 pt-2 mt-2">
                <div className="flex justify-between text-lg">
                  <span className="text-white font-semibold">Final Total:</span>
                  <span className="text-white font-bold">{(total + pendingPayment.tip).toFixed(2)} €</span>
                </div>
              </div>
            </div>

            <p className="text-slate-200 mb-6">
              Are you sure you want to confirm this payment?
            </p>
            {paymentMessage && (
                <p className="text-red-400 mb-4 text-center">{paymentMessage}</p>
              )}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowConfirmPayment(false);
                  setPendingPayment(null);
                  setShowPaymentModal(true);
                }}
                className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
              >
                Cancel
              </button>
              <button
                onClick={confirmPaymentAction}
                disabled={isProcessing}
                className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-green-600 hover:bg-green-700"
              >
                {isProcessing ? "Processing..." : "Confirm Payment"}
              </button>

            </div>
          </div>
        </div>
      )}
      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6 animate-in fade-in-0 zoom-in-95">
            <div className="mb-6">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.302 16.5c-.77.833.192 2.5 1.732 2.5z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-white text-center mb-2">
                Cancel Order
              </h3>
              <p className="text-slate-300 text-center">
                Are you sure you want to cancel this order?
                {isCreateMode ? " This will discard all items." : " This action cannot be undone."}
              </p>
            </div>

            <div className="space-y-4">
              {!isCreateMode && orderItems.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-red-400 mr-2 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="text-sm">
                      <p className="text-red-300 font-medium">This order has {orderItems.length} item{orderItems.length !== 1 ? 's' : ''}</p>
                      <p className="text-red-400/80 mt-1">
                        Cancelling will remove all items and mark the order as cancelled.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleCancelModalClose}
                  disabled={cancelling}
                  className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cancelling ? 'Cancelling...' : 'Go Back'}
                </button>
                <button
                  onClick={handleConfirmCancel}
                  disabled={cancelling}
                  className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {cancelling ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Cancelling...
                    </>
                  ) : (
                    'Cancel Order'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showReceipt && finalOrderForReceipt && (
        <ReceiptModal
          order={finalOrderForReceipt}
          business={businessData}
          onCancel={() => {
            setShowReceipt(false);
            navigate("/orders");
          }}
        />
      )}
      {showSplitModal && (
        <SplitBillModal
          items={orderItems}
          onCancel={() => setShowSplitModal(false)}
          onConfirm={handleConfirmSplit}
        />
      )}
    </div>
  );
}

export default OrderCreationPage;