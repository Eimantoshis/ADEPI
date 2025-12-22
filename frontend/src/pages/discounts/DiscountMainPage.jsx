import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Percent, Calendar, Package, ShoppingCart, Plus, ArrowLeft, Building2 } from "lucide-react";

function getDaysBetween(start, end) {
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  return Math.floor((endUTC - startUTC) / (1000 * 60 * 60 * 24));
}

const DiscountMainPage = ({ user }) => {
  const navigate = useNavigate();
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  
  const isBusinessAdmin = user?.role === 'BUSINESS_ADMIN';
  
  useEffect(() => {
    const fetchDiscounts = async () => {
      try {
        const res = await fetch("/api/discounts", {
          credentials: "include",
        });
        const data = await res.json();
        if (res.ok) {
          setDiscounts(data.discounts || []);
        } 
        else {
          console.error("Failed to fetch discounts", data.error);
        }
      } 
      catch (err) {
        console.error("Error fetching discounts:", err);
      } 
      finally {
        setLoading(false);
      }
    };

    fetchDiscounts();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        const data = await res.json();

        if (res.ok) {
          setProducts(data.products || []);
        } 
        else {
          console.error('Failed to fetch products', data.error);
        }
      } 
      catch (err) {
        console.error('Error fetching products:', err);
      } 
    };
  
    fetchProducts();
  }, []);

  const productMap = React.useMemo(() => {
    const map = {};
    for (const p of products) {
      map[String(p.id)] = p;
    }
    return map;
  }, [products]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
      <div className="max-w-7xl mx-auto px-8 py-6">
        <button
          onClick={() => navigate("/")}
          className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">
              {isBusinessAdmin ? 'All Businesses - Discounts' : 'Discounts'}
            </h1>
            <p className="text-sm text-slate-300">
              Total: {discounts.length} {discounts.length === 1 ? 'discount' : 'discounts'}
            </p>
          </div>
          <button
            onClick={() => navigate("/discounts/create")}
            className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Discount
          </button>
        </div>

        {/* Discounts List */}
        <div className="space-y-4">
          {loading ? (
            <div className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl p-12 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
              <p className="text-slate-300 mt-4">Loading discounts...</p>
            </div>
          ) : discounts.length === 0 ? (
            <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
              <Percent className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <p className="text-slate-300 text-lg">No discounts yet</p>
            </div>
          ) : (
            discounts.map((discount) => {
              const daysLeft = discount.endDate 
                ? getDaysBetween(new Date(), new Date(discount.endDate))
                : null;
              const isExpiringSoon = daysLeft !== null && daysLeft <= 7;
              const isExpired = daysLeft !== null && daysLeft < 0;

              return (
                <div
                  key={discount.id}
                  onClick={() => navigate(`/discounts/edit/${discount.id}`)}
                  className="group bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 transition-all cursor-pointer hover:bg-slate-600/20"
                >
                  <div className="flex items-center justify-between">
                    {/* Left Section */}
                    <div className="flex items-center gap-6 flex-1">
                      {/* Discount Badge */}
                      <div className="w-20 h-20 bg-gradient-to-br from-slate-500 to-slate-600 rounded-2xl flex flex-col items-center justify-center shadow-lg flex-shrink-0 border border-slate-400/30">
                        <span className="text-white text-2xl font-black">
                          {discount.amount}
                        </span>
                        <span className="text-white text-lg font-bold">
                          {discount.percentDiscount ? '%' : '€'}
                        </span>
                      </div>

                      {/* Discount Info */}
                      <div className="flex-1 min-w-0">
                        {isBusinessAdmin && discount.business && (
                          <div className="mb-3">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-500/20 text-blue-200 border border-blue-400/30">
                              {discount.business.name}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <h3 className="text-white text-xl font-semibold">
                            {discount.percentDiscount 
                              ? `${discount.amount}% Discount` 
                              : `€${discount.amount} Off`}
                          </h3>
                          {isExpired && (
                            <span className="px-2 py-1 bg-red-500/20 text-red-300 text-xs font-bold rounded-full border border-red-500/30">
                              EXPIRED
                            </span>
                          )}
                          {!isExpired && isExpiringSoon && (
                            <span className="px-2 py-1 bg-yellow-500/20 text-yellow-300 text-xs font-bold rounded-full border border-yellow-500/30">
                              EXPIRING SOON
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm flex-wrap">
                          {/* Expiry */}
                          <div className="text-slate-300">
                            <span className="font-medium">Expires:</span>{' '}
                            {discount.endDate 
                              ? isExpired
                                ? `${Math.abs(daysLeft)} days ago`
                                : `${daysLeft} days left`
                              : 'Never'}
                          </div>

                          {/* Type */}
                          <div className="text-slate-300">
                            <span className="font-medium">Type:</span>{' '}
                            {discount.individualItemDiscount 
                              ? productMap[String(discount.products[0]?.id)]?.name || 'Product'
                              : 'Entire Order'}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-slate-500 group-hover:text-white transition ml-4">
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default DiscountMainPage;