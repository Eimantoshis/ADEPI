import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { BackButton } from '../../components/BackButton';
import { useParams, useNavigate } from 'react-router-dom';

const DiscountCreationPage = (user) => {
  const { id: discountId } = useParams();
  const navigate = useNavigate();
  const [discountValue, setDiscountValue] = useState('');
  const [discountType, setDiscountType] = useState('percentage');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applyToIndividual, setApplyToIndividual] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedProductName, setSelectedProductName] = useState('');
  const today = new Date().toISOString().split("T")[0];;

  const[businessSector, setBusinessSector] = useState(null);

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
    if (!discountId) return;
    const fetchDiscount = async () => {
      try {
        const res = await fetch(`/api/discounts/${discountId}`);
        const data = await res.json();
        if (res.ok) {
          const discount=data.discount
          setDiscountValue(discount.amount);
          setDiscountType(discount.percentDiscount ? 'percentage' : 'fixed');
          setStartDate(discount.startDate?.slice(0, 10) || '');
          setEndDate(discount.endDate?.slice(0, 10) || '');
          setApplyToIndividual(discount.individualItemDiscount);
          setSelectedProductId(discount.productId || null);
          if (discount.individualItemDiscount) {
            const prodRes = await fetch('/api/products');
            const prodData = await prodRes.json();
            setProducts(prodData.products);
    
            if (discount.individualItemDiscount && discount.products?.length > 0) {
              const product = discount.products[0];
              setSelectedProductId(product.id);
              setSelectedProductName(product.name);
            }
          }
        }
      } 
      catch (err) {
        console.error("Error fetching discount:", err);
      }
    };

    fetchDiscount();
  }, [discountId]);


  useEffect(() => {
    if (applyToIndividual && products.length && selectedProductId) {
      const product = products.find(p => p.id === selectedProductId);

      if (product) setSelectedProductName(product.name);
    }
  }, [products, applyToIndividual, selectedProductId]);
  
  useEffect(() => {
    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        const res = await fetch('/api/products');
        const data = await res.json();
        setProducts(data.products);
      } 
      catch (err) {
        console.error('Error fetching products:', err);
      } 
      finally {
        setLoadingProducts(false);
      }
    };
  
    if (applyToIndividual) {
      fetchProducts();
    }
  }, [applyToIndividual]);


  const handleToggleDiscountType = () => {
    setDiscountType(prev => prev === 'percentage' ? 'fixed' : 'percentage');
  };

  const handleProductSelect = (product) => {
    setSelectedProductId(product.id);
    setSelectedProductName(product.name);
    setShowProductDropdown(false);
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(discountId ? 'Are you sure you want to delete this discount?' : 'Are you sure you want to cancel this discount creation?');
    if (!confirmed || !discountId) {
      return;
    }
    try {
      const res = await fetch(`/api/discounts/${discountId}`, {
        credentials: 'include',
        method: 'DELETE'
      });
  
      if (!res.ok) {
        const data = await res.json();
        alert(data.error || 'Failed to delete discount');
        return;
      }
      navigate('/discounts');
    } 
    catch (err) {
      console.error(err);
    }
  };
  

  const handleConfirm = async () => {
    if (applyToIndividual && !selectedProductId) {
      alert('Please select a product');
      return;
    }
  
    const discountData = {
      amount: Number(discountValue),
      percentDiscount: discountType === 'percentage',
      startDate,
      endDate: endDate || null,
      individualItemDiscount: applyToIndividual,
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
        alert(data.error || 'Failed to save discount');
        return;
      }
  
      navigate('/discounts');
    } 
    catch (err) {
      console.error(err);
    }
  };
  
  
  

  return (
    <div>
        <BackButton/>

        <div className="min-h-screen bg-gray-50 p-6">

        <div className="max-w-2xl mx-auto">
            
            <div className="bg-white rounded-lg shadow-sm p-6 space-y-6">
            <div className="flex gap-4">
                <input
                type="number"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="flex-1 px-4 py-3 border-2 border-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-gray-400"
                placeholder='Amount'
                min={0}
                />
                <button
                onClick={handleToggleDiscountType}
                className="px-6 py-3 border-2 border-gray-800 rounded flex items-center gap-2 hover:bg-gray-50 font-medium"
                >
                {discountType === 'percentage' ? '%' : '€'}
                <ChevronRight className="w-5 h-5" />
                </button>
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block mb-1 text-sm font-medium">Start date*</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-gray-400"
                  min={today}
                />
              </div>
              <div className="flex-1">
                <label className="block mb-1 text-sm font-medium">End date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-800 rounded focus:outline-none focus:ring-2 focus:ring-gray-400"
                  min={startDate || today}
                />
              </div>
            </div>
            <div className="bg-gray-400 rounded flex items-center justify-between px-4 py-3">
                <span className="text-white font-medium">Apply to individual {businessSector === "CATERING" ? "item" : "service" }</span>
                <button
                onClick={() => setApplyToIndividual(!applyToIndividual)}
                className={`w-14 h-8 rounded transition-colors ${
                    applyToIndividual ? 'bg-green-600' : 'bg-white'
                } relative`}
                >
                <span
                    className={`block w-6 h-6 rounded bg-white shadow-md transform transition-transform ${
                    applyToIndividual ? 'translate-x-7' : 'translate-x-1'
                    } absolute top-1`}
                />
                </button>
            </div>

            {applyToIndividual && (
              <div className="relative">
                <button
                  onClick={() => setShowProductDropdown(!showProductDropdown)}
                  className="w-full px-4 py-3 border-2 border-gray-800 rounded flex items-center justify-between hover:bg-gray-50"
                  disabled={loadingProducts}
                >
                  <span className="font-medium">
                    {loadingProducts ? (businessSector === "CATERING" ? 'Loading products' : 'Loading services') : (selectedProductName || (businessSector === "CATERING" ? 'Select a product' : 'Select a service'))}
                  </span>
                  <ChevronDown className="w-5 h-5" />
                </button>
                
                {showProductDropdown && products.length > 0 && (
                  <div className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-800 rounded shadow-lg max-h-60 overflow-y-auto">
                    {products.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => handleProductSelect(product)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-100 border-b border-gray-200 last:border-b-0"
                      >
                        <div className="font-medium">{product.name}</div>
                        {product.price && (
                          <div className="text-sm text-gray-600">€{product.price}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

              <div className="flex justify-between w-full pt-4">
                <button
                  onClick={handleDelete}
                  className="px-8 py-3 bg-red-600 text-black rounded-lg hover:bg-red-700 transition-colors border-3 border-black"
                >
                  { discountId ? "Delete" : "Cancel"}
                </button>
                <button
                  onClick={handleConfirm}
                  className="px-8 py-3 bg-green-600 text-black rounded-lg hover:bg-green-700 transition-colors border-3 border-black"
                >
                  Confirm
                </button>
              </div>

            </div>
        </div>
        </div>
    </div>

  );
};

export default DiscountCreationPage;