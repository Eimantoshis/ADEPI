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

  const handleSelectVariation = (groupId, variation) => {
    setSelectedByGroup((prev) => ({
      ...prev,
      [groupId]: variation,
    }));
  };

  const handleConfirm = () => {
    const selectedVariations = Object.values(selectedByGroup);

    if (!selectedVariations.length) {
      alert("Please select at least one variation.");
      return;
    }

    const selectedIds = selectedVariations.map((v) => v.id);
    const selectedLabels = selectedVariations.map((v) => v.option);
    const addedPrice = selectedVariations.reduce(
      (sum, v) => sum + (Number(v.priceModifier) || 0),
      0
    );

    onConfirm(product, selectedIds, selectedLabels, addedPrice);
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-white w-full max-w-lg mx-4 rounded-2xl p-6 shadow-xl">
        <h2 className="text-xl font-semibold mb-4">
          Choose options for: <span className="font-bold">{product.name}</span>
        </h2>

        {groups.length === 0 ? (
          <p>No variations available.</p>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {groups.map((group) => (
              <div
                key={group.id}
                className="border border-gray-300 rounded-xl p-3"
              >
                <p className="font-semibold mb-2">{group.name}</p>

                <div className="space-y-1">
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
                        className={`w-full flex justify-between items-center px-3 py-2 rounded-md border text-left
                          ${
                            isSelected
                              ? "bg-gray-800 text-white border-gray-800"
                              : "bg-gray-100 hover:bg-gray-200 border-gray-300"
                          }`}
                      >
                        <span>{variation.option}</span>
                        <span>
                          {variation.priceModifier > 0
                            ? `+ ${variation.priceModifier.toFixed(2)}`
                            : "+ 0.00"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-gray-200 transition duration-200"
          >
            Cancel
          </button>

          <button
            onClick={handleConfirm}
            className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-800 transition duration-200"
          >
            Add to order
          </button>
        </div>
      </div>
    </div>
  );
}
