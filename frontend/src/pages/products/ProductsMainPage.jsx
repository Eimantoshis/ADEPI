import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

import { ProductListCard } from "../../components/ProductListCard";
import { BackButton } from "../../components/BackButton";

function ProductsMainPage({ user }) {
    const navigate = useNavigate();

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([
        { id: "1", name: "Matcha latte", price: 3.45, variations: [1, 2]},
        { id: "2", name: "Borgir", price: 5, variations: [1, 2]},
        { id: "3", name: "Mushroom soup", price: 4.2, variations: []},
        { id: "4", name: "Foot lettuce", price: 15, variations: []}
    ]) 

    useEffect(() => {
        // const fetchProducts = async () => {
        //     try {
        //         const response = await fetch("/api/products", {
        //             credentials: "include"
        //         });

        //         const data = await response.json();

        //         if (!response.ok) {
        //             throw new Error(data.error || "Failed to fetch products");
        //         }

        //         setProducts(data.products);
        //     } catch (err) {
        //         setError(err.message);
        //     } finally {
        //         setLoading(false);
        //     }
        // };

        // fetchProducts();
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
                        <ProductListCard key={product.id} productName={product.name} hasVariations={product.variations.length > 0} price={product.price.toFixed(2)}
                            onClick={() => navigate(`/products/${product.id}`)}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

export default ProductsMainPage;