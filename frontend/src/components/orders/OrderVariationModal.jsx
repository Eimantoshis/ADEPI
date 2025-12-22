import { useMemo, useState } from "react";

export function OrderVariationModal({ product, onCancel, onConfirm }) {
  const groups = useMemo(() => {
    const rawGroups = product?.variationGroups || [];

    return rawGroups.map((group, index) => ({
      id: group.id || `grp-${index}`,
      name: group.name || group.group || "Options",
      variations: (group.variations || []).map((v, idx) => ({
        id: v.id || `var-${index}-${idx}`,
        option: v.option || v.variationName || "Option",
        priceModifier: Number(
          v.priceModifier != null ? v.priceModifier : 0
        ),
      })),
    }));
  }, [product]);

  const [selectedByGroup, setSelectedByGroup] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectVariation = (groupId, variation) => {
    setSelectedByGroup((prev) => {
      // If clicking the same variation, unselect it
      if (prev[groupId]?.id === variation.id) {
        const newState = { ...prev };
        delete newState[groupId];
        return newState;
      }
      
      // Otherwise, select this variation for this group only
      return {
        ...prev,
        [groupId]: variation,
      };
    });
  };

  const handleConfirm = () => {
    let selectedByGroupArray = [];
    for (let group in selectedByGroup) {
      selectedByGroupArray.push({ id: group, varOpt: selectedByGroup[group]})
    }

    const sortedSelectedByGroupArray = selectedByGroupArray.sort((a, b) => {
      return a.id.localeCompare(b.id);
    });

    const selectedVariations = sortedSelectedByGroupArray.map(group => group.varOpt);

    // Require at least one variation if groups exist
    if (groups.length > 0 && !selectedVariations.length) {
      alert("Please select a variation before adding to order.");
      return;
    }

    setIsSubmitting(true);
    const selectedIds = selectedVariations.map((v) => v.id);
    const selectedLabels = selectedVariations.map((v) => v.option);
    const addedPrice = selectedVariations.reduce(
      (sum, v) => sum + (Number(v.priceModifier) || 0),
      0
    );

    onConfirm(product, selectedIds, selectedLabels, addedPrice);
  };

  const totalAddedPrice = Object.values(selectedByGroup).reduce(
    (sum, v) => sum + (Number(v.priceModifier) || 0),
    0
  );

  const selectedGroup = Object.keys(selectedByGroup)[0] || null;
  const selectedVariation = selectedGroup ? selectedByGroup[selectedGroup] : null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-lg w-full border border-slate-500/30">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-500/30">
          <h2 className="font-bold text-xl text-white text-center">
            Customize your order
          </h2>
          <p className="text-slate-300 text-sm text-center mt-1">
            Choose an option for <span className="font-semibold text-white">{product.name}</span>
          </p>
          <p className="text-slate-400 text-xs text-center mt-1">
            Click again to unselect
          </p>
        </div>

        {/* Content */}
        <div className="px-6 py-4 max-h-[60vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
          {groups.length === 0 ? (
            <div className="bg-white/5 rounded-xl p-6 border border-white/10 text-center">
              <p className="text-slate-300">No variations available for this product.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => {
                const isGroupSelected = selectedGroup === group.id;
                // const isGroupDisabled = selectedGroup && selectedGroup !== group.id;
                const isGroupDisabled = false;

                return (
                  <div
                    key={group.id}
                    className={`bg-white/5 rounded-xl p-4 border transition-all ${
                      isGroupDisabled 
                        ? 'border-white/5 opacity-40' 
                        : 'border-white/10'
                    }`}
                  >
                    <h3 className={`font-semibold mb-3 text-lg ${
                      isGroupDisabled ? 'text-slate-500' : 'text-white'
                    }`}>
                      {group.name}
                    </h3>

                    <div className="space-y-2">
                      {group.variations.map((variation) => {
                        const isSelected =
                          selectedByGroup[group.id]?.id === variation.id;

                        return (
                          <button
                            key={variation.id}
                            type="button"
                            onClick={() =>
                              handleSelectVariation(group.id, variation)
                            }
                            disabled={isGroupDisabled}
                            className={`w-full flex justify-between items-center px-4 py-3 rounded-lg border transition-all duration-200 ${
                              isSelected
                                ? "bg-gradient-to-r from-blue-500/30 to-blue-600/30 border-blue-400/50 text-white shadow-lg shadow-blue-500/10"
                                : isGroupDisabled
                                ? "bg-slate-700/30 border-slate-500/20 text-slate-500 cursor-not-allowed"
                                : "bg-slate-700/50 border-slate-500/30 hover:bg-slate-600/50 hover:border-slate-400/50 text-slate-300"
                            }`}
                          >
                            <div className="flex items-center">
                              {isSelected ? (
                                <div className="w-4 h-4 mr-3 rounded-full bg-gradient-to-r from-blue-400 to-blue-500 flex items-center justify-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                                </div>
                              ) : (
                                <div className={`w-4 h-4 mr-3 rounded-full border ${
                                  isGroupDisabled ? 'border-slate-500/30' : 'border-slate-400/50'
                                }`}></div>
                              )}
                              <span className="font-medium">{variation.option}</span>
                            </div>
                            <span className={`font-semibold ${
                              isSelected 
                                ? 'text-blue-300' 
                                : isGroupDisabled 
                                ? 'text-slate-500' 
                                : 'text-slate-300'
                            }`}>
                              {variation.priceModifier > 0
                                ? `+${variation.priceModifier.toFixed(2)} €`
                                : "Free"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Price Summary */}
          {totalAddedPrice > 0 && (
            <div className="mt-6 bg-gradient-to-r from-blue-500/10 to-blue-600/10 rounded-xl p-4 border border-blue-500/20">
              <div className="flex justify-between items-center">
                <span className="text-blue-300 font-medium">Additional cost:</span>
                <span className="text-blue-300 font-bold text-lg">
                  +{totalAddedPrice.toFixed(2)} €
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-500/30">
          <div className="flex gap-3">
            <button
              className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              onClick={handleConfirm}
              disabled={isSubmitting || groups.length === 0 || Object.keys(selectedByGroup).length === 0}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Adding...
                </>
              ) : (
                'Add to Order'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}