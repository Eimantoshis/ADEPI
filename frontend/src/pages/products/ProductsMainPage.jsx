import { useNavigate } from "react-router-dom";

import { ProductListCard } from "../../components/ProductListCard";
import { BackButton } from "../../components/BackButton";

function ProductsMainPage({ user }) {
    const navigate = useNavigate();

    return (
        <div>
            <BackButton />

            <div className="flex justify-between items-center p-4 px-10">
                <div>Products</div>
                <div>Total: 124</div>
                <button onClick={() => navigate("/products/add")} className="bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white font-semibold px-6 py-2 rounded-full transition cursor-pointer">Create New Product</button>
            </div>

            <ProductListCard productName="Matcha latte" hasVariations={true} price="3.45" />
            <ProductListCard productName="Borgir" hasVariations={true} price="5.00" />
            <ProductListCard productName="Mushroom soup" hasVariations={false} price="4.20" />
            <ProductListCard productName="Foot lettuce" hasVariations={false} price="15.00" />

        </div>
    )
}

export default ProductsMainPage;