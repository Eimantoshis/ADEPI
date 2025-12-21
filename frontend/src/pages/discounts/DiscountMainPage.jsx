import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import percentIcon from '../../images/percentIcon.png';

function getDaysBetween(start, end) {
  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endUTC = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());

  return Math.floor((endUTC - startUTC) / (1000 * 60 * 60 * 24));
}


const DiscountMainPage = () => {
  const navigate = useNavigate();
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  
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

        setProducts(data.products);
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
    <div className="min-h-screen bg-gray-50">
      <BackButton to="/" />

      <div className="flex justify-between items-center p-4 px-10">
        <div>Discounts</div>
        <div>Total: {discounts.length}</div>
        <button
          onClick={() => navigate("/discounts/create")}
          className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition cursor-pointer"
        >
          Create New Discount
        </button>
      </div>

      <div className="max-w-4xl mx-auto mt-6 space-y-4">
        {loading ? (
          <div>Loading discounts...</div>
        ) : discounts.length === 0 ? (
          <div>No discounts found.</div>
        ) : (
          discounts.map((discount) => (
            <div
              key={discount.id}
              onClick={() => navigate(`/discounts/edit/${discount.id}`)}
              className="bg-white p-4 flex justify-between items-center border-2"
            >
              <div>
                <div className="font-medium text-lg">
                  <div className="flex items-center">
                    <img src={percentIcon} alt="(%)" className="w-10 h-10" />
                    <span className="ml-2">
                      {discount.percentDiscount ? `${discount.amount} %` : `${discount.amount} €`}
                    </span>
                  </div>
                </div>
                <div className="text-sm text-gray-600">
                  Expires in: 
                  {discount.endDate ? " " +getDaysBetween(new Date(), new Date(discount.endDate)) + " days" : " never"}
                </div>
              </div>

              <div className="text-right">
                Type:
                {discount.individualItemDiscount ? (
                  <> Product
                  <div>
                    {productMap[String(discount.products[0].id)]?.name || '—'}
                  </div>
                  </>
                  ) :  (
                    " Order"
                  )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default DiscountMainPage;
