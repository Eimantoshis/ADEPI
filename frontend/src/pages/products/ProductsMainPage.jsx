import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";

import { ProductListCard } from "../../components/ProductListCard";
import { BackButton } from "../../components/BackButton";

function ProductsMainPage({ user }) {
    const navigate = useNavigate();

    const [products, setProducts] = useState([
        { id: "1", name: "Matcha latte", price: 3.45, variations: [1, 2]},
        { id: "2", name: "Borgir", price: 5, variations: [1, 2]},
        { id: "3", name: "Mushroom soup", price: 4.2, variations: []},
        { id: "4", name: "Foot lettuce", price: 15, variations: []}
    ]) 

    return (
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
    )
}

export default ProductsMainPage;