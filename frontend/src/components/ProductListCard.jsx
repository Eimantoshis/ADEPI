import iconImage from '../images/products.png';

export function ProductListCard ({ productName, hasVariations = false, price, onClick = () => {} }) {
    return (
        <button
            onClick={onClick}
            className="flex justify-between items-start border-2 border-black px-10 py-4 mb-5 rounded-none w-19/20 mx-auto text-left hover:bg-gray-100 transition cursor-pointer"
        >
        
        {/* Left side: icon + text */}
        <div className="flex flex-col">
            <div className="flex items-center space-x-2">
            {iconImage && <img src={iconImage} alt="icon" className="w-6 h-6" />}
            <span className="font-semibold">{productName}</span>
            </div>

            {hasVariations && (
                <span className="text-sm text-gray-600 mt-1">Has variations</span>
            )}
        </div>

        {/* Right side: price */}
        <div className="flex items-start">
            <span className="font-semibold">{price}</span>
        </div>
        </button>
    );
};