import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

import { ProductListCard } from "../../components/ProductListCard";
import { BackButton } from "../../components/BackButton";

function ProductsMainPage() {
    const navigate = useNavigate();

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([]) 

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch("/api/products", {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Failed to fetch products");
                }

                const retrievedProducts = data.products;
                retrievedProducts.sort((a, b) => a.name.localeCompare(b.name));
                setProducts(retrievedProducts || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProducts();
    }, []);

    return (
        <div>
            {loading && <div className="flex items-center justify-center h-screen text-2xl font-semibold">Loading products...</div>}
            {error && <p>Error: {error}</p>}
            {!loading && !error && (
                <div>
                    <BackButton />

                    <div className="flex justify-between items-center p-4 px-10">
                        <div>Products</div>
                        <div>Total: {products.length}</div>
                        <button onClick={() => navigate("/products/add")} className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition cursor-pointer">Create New Product</button>
                    </div>

                    {products.map((product) => (
                        <ProductListCard key={product.id} productName={product.name} hasVariations={product.variationGroups?.length > 0} price={parseFloat(product.price).toFixed(2)}
                            onClick={() => navigate(`/products/${product.id}`)}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

export default ProductsMainPage;