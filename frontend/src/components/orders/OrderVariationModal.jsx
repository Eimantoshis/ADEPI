import { useState } from "react";


export function OrderVariationModal({ product, onCancel, onConfirm }) {
  const [selected, setSelected] = useState(() => {
    const initial = {};
    product.variationGroups.forEach((group) => {
      if (group.variations.length) {
        initial[group.id] = group.variations[0].id;
      }
    });
    return initial;
  });

  const handleChange = (groupId, variationId) => {
    setSelected((prev) => ({ ...prev, [groupId]: variationId }));
  };

  const handleConfirm = () => {
    const selectedVariationIds = [];
    const selectedLabels = [];
    let extraPrice = 0;

    product.variationGroups.forEach((group) => {
      const selectedId = selected[group.id];
      const v = group.variations.find((vv) => vv.id === selectedId);
      if (v) {
        selectedVariationIds.push(v.id);
        selectedLabels.push(`${group.name}: ${v.option}`);
        extraPrice += v.priceModifier;
      }
    });

    onConfirm(product, selectedVariationIds, selectedLabels, extraPrice);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-gray-200 p-6 w-80 shadow-lg border border-black">
        <h2 className="text-center font-semibold mb-4">{product.name}</h2>

        {product.variationGroups.map((group) => (
          <div key={group.id} className="mb-3">
            <div className="mb-1 text-sm font-medium">{group.name}:</div>
            <div className="flex items-center border border-black bg-white">
              <select
                className="flex-1 px-2 py-1 outline-none bg-white"
                value={selected[group.id]}
                onChange={(e) => handleChange(group.id, e.target.value)}
              >
                {group.variations.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.option}
                  </option>
                ))}
              </select>
              <div className="px-2 text-lg">›</div>
            </div>
          </div>
        ))}

        <div className="mt-4 flex justify-between gap-3">
          <button
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-md border border-black"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-md border border-black"
            onClick={handleConfirm}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
