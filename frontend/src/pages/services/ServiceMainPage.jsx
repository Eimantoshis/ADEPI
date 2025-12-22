import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { PlusCircle } from "lucide-react";
import { ArrowLeft } from "lucide-react";

import { ProductListCard } from "../../components/ProductListCard";
import { BackButton } from "../../components/BackButton";

function ServicesMainPage() {
    const navigate = useNavigate();

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [products, setProducts] = useState([]);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch("/api/products", {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Failed to fetch services");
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

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
                    <p className="text-slate-300 text-lg">Loading services...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-8 py-6 max-w-md text-center">
                    <p className="text-red-400 font-semibold text-lg mb-2">Error loading services</p>
                    <p className="text-slate-300">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
            <div className="max-w-6xl mx-auto px-8 py-6">
                <button
                    onClick={() => window.history.back()}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Dashboard
                </button>

                {/* Header Section */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Services</h1>
                        <p className="text-slate-300 mt-1">Manage your service catalog</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-2">
                            <span className="text-slate-300">Total: </span>
                            <span className="text-white font-semibold">{products.length}</span>
                        </div>
                        
                        <button 
                            onClick={() => navigate("/products/add")} 
                            className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-green-500/20 active:scale-[0.98] cursor-pointer"
                        >
                            <PlusCircle className="w-5 h-5" />
                            Create New Service
                        </button>
                    </div>
                </div>

                {/* Products Grid */}
                {products.length === 0 ? (
                    <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 250px)' }}>
                        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-8 py-10 max-w-md text-center">
                            <p className="text-white font-semibold text-lg mb-2">No services found</p>
                            <p className="text-slate-300 mb-4">Get started by creating your first service</p>
                            <button 
                                onClick={() => navigate("/products/add")} 
                                className="inline-flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-6 py-2 rounded-lg transition"
                            >
                                <PlusCircle className="w-4 h-4" />
                                Create Service
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {products.map((product) => (
                            <div 
                                key={product.id} 
                                className="group cursor-pointer"
                                onClick={() => navigate(`/products/${product.id}`)}
                            >
                                <ProductListCard 
                                    productName={product.name} 
                                    hasVariations={product.variationGroups?.length > 0} 
                                    price={parseFloat(product.price).toFixed(2)}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default ServicesMainPage;