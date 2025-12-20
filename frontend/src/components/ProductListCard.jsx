import { Settings, Tag, ChevronRight } from "lucide-react";

export function ProductListCard({ productName, hasVariations = false, price, onClick = () => {} }) {
    return (
        <button
            onClick={onClick}
            className="w-full bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 transition-all duration-200 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] text-left cursor-pointer group relative overflow-hidden"
        >
            {/* Subtle hover effect background */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/0 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
            
            {/* Content */}
            <div className="relative">
                <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="flex-shrink-0">
                                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-slate-600 to-slate-700 border border-white/10 flex items-center justify-center">
                                    <Tag className="w-5 h-5 text-slate-300" />
                                </div>
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <h3 className="text-lg font-semibold text-white truncate">
                                    {productName}
                                </h3>
                            </div>
                        </div>

                        {hasVariations && (
                            <div className="inline-flex items-center gap-2 bg-blue-500/20 border border-blue-400/30 rounded-lg px-3 py-1 mt-2">
                                <Settings className="w-3 h-3 text-blue-300" />
                                <span className="text-blue-300 text-xs font-medium">Has variations</span>
                            </div>
                        )}
                    </div>

                    <div className="ml-4 flex-shrink-0">
                        <div className="text-right">
                            <span className="text-2xl font-bold text-white">{price} €</span>
                        </div>
                    </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className="flex items-center gap-2 text-slate-400 text-sm">
                        <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                        <span>Product</span>
                    </div>
                    
                    <div className="flex items-center gap-1 text-slate-300 text-sm group-hover:text-white transition-colors">
                        <span>View details</span>
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                </div>
            </div>
        </button>
    );
}