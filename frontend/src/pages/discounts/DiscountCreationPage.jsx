import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronDown, X, CheckCircle, AlertCircle, Trash2, Save, ArrowLeft } from 'lucide-react';

const DiscountCreationPage = ({ user }) => {
  const { id: discountId } = useParams();
  const navigate = useNavigate();
  
  const [discountValue, setDiscountValue] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applyToIndividual, setApplyToIndividual] = useState(false);

  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState(null);
  const [selectedBusinessName, setSelectedBusinessName] = useState('');
  const [showBusinessDropdown, setShowBusinessDropdown] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedProductName, setSelectedProductName] = useState('');
  
  const [showModal, setShowModal] = useState(false);
  const [modalConfig, setModalConfig] = useState({ type: '', message: '', title: '' });
  
  const today = new Date().toISOString().split("T")[0];

  const isManager = user?.role === 'MANAGER';
  const isBusinessAdmin = user?.role === 'BUSINESS_ADMIN';

  const [businessSector, setBusinessSector] = useState(null);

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
      }
    }

    if (user && user.role !== "SUPER_ADMIN") {
      checkBusinessSector();
    }
  }, [user]);

  useEffect(() => {
    if (isManager && user?.employerBusiness?.id) {
      setSelectedBusinessId(user.employerBusiness.id);
      setSelectedBusinessName(user.employerBusiness.name);
    }
  }, [isManager, user?.employerBusiness?.id, user?.employerBusiness?.name]);

  useEffect(() => {
    if (!isBusinessAdmin) return;

    const fetchBusinesses = async () => {
      try {
        const res = await fetch('/api/business', { credentials: 'include' });
        const data = await res.json();
        if (res.ok) {
          setBusinesses(data.businesses || []);
          
          // Auto-select if only one business
          if (data.businesses?.length === 1) {
            setSelectedBusinessId(data.businesses[0].id);
            setSelectedBusinessName(data.businesses[0].name);
          }
        }
      } catch (err) {
        console.error('Error fetching businesses:', err);
      }
    };

    fetchBusinesses();
  }, [isBusinessAdmin]);

  // Fetch discount data
  useEffect(() => {
    if (!discountId) return;
    const fetchDiscount = async () => {
      try {
        const res = await fetch(`/api/discounts/${discountId}`, {
          credentials: 'include'
        });
        const data = await res.json();
        if (res.ok) {
          const discount = data.discount;
          setDiscountValue(discount.amount);
          setDiscountType(discount.percentDiscount ? 'percentage' : 'fixed');
          setStartDate(discount.startDate?.slice(0, 10) || '');
          setEndDate(discount.endDate?.slice(0, 10) || '');
          setApplyToIndividual(discount.individualItemDiscount);
          
          // Set business (only for business admin who might be editing different business)
          if (discount.businessId && isBusinessAdmin && !selectedBusinessId) {
            setSelectedBusinessId(discount.businessId);
            const business = businesses.find(b => b.id === discount.businessId);
            if (business) setSelectedBusinessName(business.name);
          }

          // Set product if individual discount
          if (discount.individualItemDiscount && discount.products?.length > 0) {
            const product = discount.products[0];
            setSelectedProductId(product.id);
            setSelectedProductName(product.name);
          }
        }
      } 
      catch (err) {
        console.error("Error fetching discount:", err);
      }
    };

    // Wait for businesses to load for business admin
    if ((isBusinessAdmin && businesses.length > 0) || isManager) {
      fetchDiscount();
    }
  }, [discountId, businesses, isManager, isBusinessAdmin, selectedBusinessId]);

  useEffect(() => {
    const fetchProducts = async () => {
      if (!selectedBusinessId) return;
      
      setLoadingProducts(true);
      try {
        const res = await fetch(`/api/products/business/${selectedBusinessId}`, {
          credentials: 'include'
        });
        const data = await res.json();
        setProducts(data.products || []);
      } 
      catch (err) {
        console.error('Error fetching products:', err);
      } 
      finally {
        setLoadingProducts(false);
      }
    };
  
    if (applyToIndividual && selectedBusinessId) {
      fetchProducts();
    } else if (!applyToIndividual) {
      setProducts([]);
      setSelectedProductId(null);
      setSelectedProductName('');
    }
  }, [applyToIndividual, selectedBusinessId]);

  const showNotification = (type, title, message) => {
    setModalConfig({ type, title, message });
    setShowModal(true);
  };

  const handleToggleDiscountType = () => {
    setDiscountType(prev => prev === 'percentage' ? 'fixed' : 'percentage');
  };

  const handleBusinessSelect = (business) => {
    setSelectedBusinessId(business.id);
    setSelectedBusinessName(business.name);
    setShowBusinessDropdown(false);
    setSelectedProductId(null);
    setSelectedProductName('');
  };

  const handleProductSelect = (product) => {
    setSelectedProductId(product.id);
    setSelectedProductName(product.name);
    setShowProductDropdown(false);
  };

  const handleDelete = async () => {
    if (!discountId) {
      navigate('/discounts');
      return;
    }
    
    setModalConfig({
      type: 'confirm',
      title: 'Delete Discount',
      message: 'Are you sure you want to delete this discount? This action cannot be undone.',
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/discounts/${discountId}`, {
            credentials: 'include',
            method: 'DELETE'
          });
      
          if (!res.ok) {
            const data = await res.json();
            showNotification('error', 'Error', data.error || 'Failed to delete discount');
            return;
          }
          showNotification('success', 'Success', 'Discount deleted successfully');
          setTimeout(() => navigate('/discounts'), 1500);
        } 
        catch (err) {
          console.error(err);
          showNotification('error', 'Error', 'An unexpected error occurred');
        }
      }
    });
    setShowModal(true);
  };

  const handleConfirm = async () => {
    if (!selectedBusinessId) {
      showNotification('error', 'Validation Error', 'Please select a business');
      return;
    }

    if (applyToIndividual && !selectedProductId) {
      showNotification('error', 'Validation Error', `Please select a ${businessSector === "CATERING" ? "product" : "service"} for individual item discount`);
      return;
    }
  
    const discountData = {
      amount: Number(discountValue),
      percentDiscount: discountType === 'percentage',
      startDate,
      endDate: endDate || null,
      individualItemDiscount: applyToIndividual,
      businessId: selectedBusinessId,
      productId: applyToIndividual ? selectedProductId : null
    };
  
    try {
      const method = discountId ? 'PUT' : 'POST';
      const url = discountId ? `/api/discounts/${discountId}` : '/api/discounts';
      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(discountData)
      });
  
      const data = await res.json();
      if (!res.ok) {
        showNotification('error', 'Error', data.error || 'Failed to save discount');
        return;
      }
  
      showNotification('success', 'Success', `Discount ${discountId ? 'updated' : 'created'} successfully`);
      setTimeout(() => navigate('/discounts'), 1500);
    } 
    catch (err) {
      console.error(err);
      showNotification('error', 'Error', 'An unexpected error occurred');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
      <div className="max-w-3xl mx-auto px-8 py-6">
        <button
          onClick={() => navigate('/discounts')}
          className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Discounts
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">
              {discountId ? 'Edit Discount' : 'Create New Discount'}
            </h1>
            <p className="text-slate-400">Configure discount settings and apply to products</p>
          </div>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 space-y-6">
          {/* Business Selector - Only for BUSINESS_ADMIN with multiple businesses */}
          {isBusinessAdmin && businesses.length > 1 && (
            <div className="relative">
              <label className="block text-slate-300 text-sm font-medium mb-2">
                Business <span className="text-red-400">*</span>
              </label>
              <button
                onClick={() => setShowBusinessDropdown(!showBusinessDropdown)}
                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-xl flex items-center justify-between hover:bg-slate-600/50 transition text-white"
              >
                <span className={selectedBusinessName ? 'text-white' : 'text-slate-500'}>
                  {selectedBusinessName || 'Select a business'}
                </span>
                <ChevronDown className="w-5 h-5 text-slate-400" />
              </button>
              
              {showBusinessDropdown && (
                <div className="absolute z-10 w-full mt-2 bg-slate-800 border border-slate-600/50 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                  {businesses.map((business) => (
                    <button
                      key={business.id}
                      onClick={() => handleBusinessSelect(business)}
                      className="w-full px-4 py-3 text-left hover:bg-slate-700 text-white border-b border-slate-700/50 last:border-b-0 transition"
                    >
                      <div className="font-medium">{business.name}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {((isBusinessAdmin && businesses.length === 1) || isManager) && selectedBusinessId && (
            <div className="bg-slate-700/30 rounded-xl px-6 py-4 border border-slate-500/30">
              <label className="block text-slate-400 text-sm font-medium mb-1">
                Business
              </label>
              <p className="text-white font-medium">
                {selectedBusinessName || user?.employerBusiness?.name || 'Business'}
              </p>
            </div>
          )}

          {/* Discount Value */}
          <div>
            <label className="block text-slate-300 text-sm font-medium mb-2">Discount Amount <span className="text-red-400">*</span></label>
            <div className="flex gap-3">
              <input
                type="text"
                value={discountValue}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '' || /^\d*\.?\d*$/.test(value)) {
                    setDiscountValue(value);
                  }
                }}
                onKeyDown={(e) => {
                  if (!/[\d\.]|Backspace|Delete|Tab|ArrowLeft|ArrowRight|ArrowUp|ArrowDown/.test(e.key)) {
                    e.preventDefault();
                  }
                  
                  if (e.key === '.' && e.target.value.includes('.')) {
                    e.preventDefault();
                  }
                  
                  if (e.key === 'e' || e.key === 'E' || e.key === '-' || e.key === '+') {
                    e.preventDefault();
                  }
                }}
                onBlur={(e) => {
                  const value = e.target.value;
                  const numValue = parseFloat(value);
                  
                  if (value && !isNaN(numValue)) {
                    if (numValue < 0.1) {
                      setDiscountValue("0.10"); 
                    } else {
                      setDiscountValue(numValue.toFixed(2));
                    }
                  } else if (value === '' || value === '.') {
                    setDiscountValue("0.10");
                  }
                }}
                className="flex-1 px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-xl text-white focus:outline-none focus:border-slate-400 placeholder-slate-500"
                placeholder="0.10"
              />
              <button
                onClick={handleToggleDiscountType}
                className="px-6 py-3 bg-slate-600 hover:bg-slate-500 border border-slate-500/30 rounded-xl flex items-center gap-2 font-bold text-white transition"
              >
                {discountType === 'percentage' ? '%' : '€'}
              </button>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">
                Start Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-xl text-white focus:outline-none focus:border-slate-400"
                min={today}
              />
            </div>
            <div>
              <label className="block text-slate-300 text-sm font-medium mb-2">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-xl text-white focus:outline-none focus:border-slate-400"
                min={startDate || today}
              />
            </div>
          </div>

          {/* Apply to Individual - with sector-based text */}
          <div className="bg-slate-600/30 rounded-xl flex items-center justify-between px-6 py-4 border border-slate-500/30">
            <span className="text-white font-medium">
              Apply to individual {businessSector === "CATERING" ? "item" : "service"}
            </span>
            <button
              onClick={() => setApplyToIndividual(!applyToIndividual)}
              className={`w-14 h-8 rounded-full transition-colors relative ${
                applyToIndividual ? 'bg-green-600' : 'bg-slate-500'
              }`}
            >
              <span
                className={`block w-6 h-6 rounded-full bg-white shadow-md transform transition-transform absolute top-1 ${
                  applyToIndividual ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Product Selector - with sector-based text */}
          {applyToIndividual && (
            <div className="relative">
              <label className="block text-slate-300 text-sm font-medium mb-2">
                Select {businessSector === "CATERING" ? "Product" : "Service"}
              </label>
              {!selectedBusinessId ? (
                <div className="w-full px-4 py-3 bg-slate-700/30 border border-slate-500/30 rounded-xl text-slate-500 italic">
                  Please select a business first
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowProductDropdown(!showProductDropdown)}
                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-xl flex items-center justify-between hover:bg-slate-600/50 transition text-white"
                    disabled={loadingProducts}
                  >
                    <span className={selectedProductName ? 'text-white' : 'text-slate-500'}>
                      {loadingProducts 
                        ? `Loading ${businessSector === "CATERING" ? "products" : "services"}...` 
                        : (selectedProductName || `Select a ${businessSector === "CATERING" ? "product" : "service"}`)}
                    </span>
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  </button>
                  
                  {showProductDropdown && products.length > 0 && (
                    <div className="absolute z-10 w-full mt-2 bg-slate-800 border border-slate-600/50 rounded-xl shadow-2xl max-h-60 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
                      {products.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => handleProductSelect(product)}
                          className="w-full px-4 py-3 text-left hover:bg-slate-700 text-white border-b border-slate-700/50 last:border-b-0 transition"
                        >
                          <div className="font-medium">{product.name}</div>
                          {product.price && (
                            <div className="text-sm text-slate-400">€{product.price}</div>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {!loadingProducts && products.length === 0 && (
                    <div className="mt-2 text-sm text-slate-400 italic">
                      No {businessSector === "CATERING" ? "products" : "services"} available for this business
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={handleDelete}
              className="flex-1 px-6 py-3 bg-red-600/80 hover:bg-red-600 text-white font-bold rounded-xl transition flex items-center justify-center gap-2"
            >
              <Trash2 className="w-5 h-5" />
              {discountId ? 'Delete' : 'Cancel'}
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              Confirm
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[80] p-4">
          <div className="bg-gradient-to-br from-slate-600/95 to-slate-700/95 backdrop-blur-md rounded-2xl shadow-2xl max-w-md w-full border border-slate-500/30 p-6 animate-in fade-in-0 zoom-in-95">
            <div className="mb-6">
              <div className={`w-12 h-12 mx-auto mb-4 rounded-full flex items-center justify-center ${
                modalConfig.type === 'success' ? 'bg-green-500/20' : 
                modalConfig.type === 'error' ? 'bg-red-500/20' : 
                'bg-yellow-500/20'
              }`}>
                {modalConfig.type === 'success' ? (
                  <CheckCircle className="w-6 h-6 text-green-400" />
                ) : modalConfig.type === 'error' ? (
                  <AlertCircle className="w-6 h-6 text-red-400" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-yellow-400" />
                )}
              </div>
              <h3 className="text-xl font-semibold text-white text-center mb-2">
                {modalConfig.title}
              </h3>
              <p className="text-slate-300 text-center">
                {modalConfig.message}
              </p>
            </div>

            <div className="flex gap-3">
              {modalConfig.type === 'confirm' ? (
                <>
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setShowModal(false);
                      modalConfig.onConfirm?.();
                    }}
                    className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                  >
                    Delete
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setShowModal(false)}
                  className="w-full px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscountCreationPage;