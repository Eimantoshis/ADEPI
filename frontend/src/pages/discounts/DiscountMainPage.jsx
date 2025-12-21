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
    <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
      <div className="max-w-7xl mx-auto px-8 py-6">
        <button
          onClick={() => navigate("/")}
          className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Discounts</h1>
            <p className="text-slate-400">Manage your discount codes and promotions</p>
          </div>
          <button
            onClick={() => navigate("/discounts/create")}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg transition flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Discount
          </button>
        </div>

        {/* Stats Card */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center">
            <Percent className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <p className="text-slate-400 text-sm">Total Active Discounts</p>
            <p className="text-white text-2xl font-bold">{discounts.length}</p>
          </div>
        </div>
      </div>
    </div>

    {/* Discounts List */}
    <div className="space-y-4">
      {loading ? (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <p className="text-slate-300 mt-4">Loading discounts...</p>
        </div>
      ) : discounts.length === 0 ? (
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 bg-slate-700/50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Percent className="w-8 h-8 text-slate-500" />
          </div>
          <p className="text-slate-300 text-lg font-medium mb-2">No discounts yet</p>
          <p className="text-slate-500">Create your first discount to get started</p>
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
              className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                {/* Left Section */}
                <div className="flex items-center gap-6 flex-1">
                  {/* Discount Badge */}
                  <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex flex-col items-center justify-center shadow-lg">
                    <span className="text-white text-2xl font-black">
                      {discount.amount}
                    </span>
                    <span className="text-white text-lg font-bold">
                      {discount.percentDiscount ? '%' : '€'}
                    </span>
                  </div>

                  {/* Discount Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-white text-lg font-bold">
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
                      {/* Business name - only for admins */}
                      {isBusinessAdmin && discount.business && (
                        <div className="flex items-center gap-2 text-slate-400">
                          <Building2 className="w-4 h-4" />
                          <span>{discount.business.name}</span>
                        </div>
                      )}

                      {/* Expiry */}
                      <div className="flex items-center gap-2 text-slate-400">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {discount.endDate 
                            ? isExpired
                              ? `Expired ${Math.abs(daysLeft)} days ago`
                              : `${daysLeft} days left`
                            : 'No expiry'}
                        </span>
                      </div>

                      {/* Type */}
                      <div className="flex items-center gap-2 text-slate-400">
                        {discount.individualItemDiscount ? (
                          <>
                            <Package className="w-4 h-4" />
                            <span>Product: {productMap[String(discount.products[0]?.id)]?.name || 'Unknown'}</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-4 h-4" />
                            <span>Entire Order</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Arrow Icon */}
                <div className="text-slate-500 group-hover:text-white transition">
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