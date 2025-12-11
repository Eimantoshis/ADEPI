import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect, useRef } from "react";

import { BackButton } from "../../components/BackButton";

function ProductEditPage({ user }) {
    const { id } = useParams();

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const buttonRef = useRef(null);
    const varGroupNameInputRef = useRef(null);

    const [newGroupName, setNewGroupName] = useState("");
    const [showVarGroupNameInput, setShowVarGroupNameInput] = useState(false);

    const [newVariationInputs, setNewVariationInputs] = useState({});

    const [product, setProduct] = useState({
        name: "Matcha latte",
        description: "",
        price: 3.45,
        taxGroup: "tax1",
        status: "AVAILABLE",
        variationGroups: [
            { groupName: "Pienas", variations: [
                { variationName: "Veganiškas", priceModifier: 1.2 },
                { variationName: "Šviežias", priceModifier: 1.3 }
            ]}
        ]
    })

    const [taxGroups, setTaxGroups] = useState([
        { id: "tax1", name: "Tax Group 1 - 20%" },
        { id: "tax2", name: "Tax Group 2 - 21%" }
    ]);

    // Toggle the dropdown visibility when the > button is clicked
    const toggleDropdown = (e) => {
        e.stopPropagation(); // Prevent triggering the disable button action
        setIsDropdownOpen(!isDropdownOpen);
    };

    // Handle the "Remove" functionality
    const handleRemove = async () => {
        setProduct((prev) => ({
            ...prev,
            status: "REMOVED"
        }));

        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include", // important for cookies
                body: JSON.stringify(product)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Failed to make product state REMOVED");
                return;
            }

            console.log("Product state changed to REMOVED:", data.product);
            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
        }
        

        setIsDropdownOpen(false);  // Close the dropdown when Remove is clicked
    };

    // Handle the "Disable" functionality
    const handleDisable = async () => {
        setProduct((prev) => ({
            ...prev,
            status: "UNAVAILABLE"
        }));

        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include", // important for cookies
                body: JSON.stringify(product)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Failed to disable product");
                return;
            }

            console.log("Product disabled:", data.product);
            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
        }

        setIsDropdownOpen(false);  // Close the dropdown when Disable is clicked
    };

    // Handle the "Disable" functionality
    const handleEnable = async () => {
        setProduct((prev) => ({
            ...prev,
            status: "AVAILABLE"
        }));

        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include", // important for cookies
                body: JSON.stringify(product)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Failed to enable product");
                return;
            }

            console.log("Product enabled:", data.product);
            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
        }

        setIsDropdownOpen(false);  // Close the dropdown when Disable is clicked
    };

    const handleSaveProduct = async () => {
        const productNamePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u
        const descriptionPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;

        if (!product.name.trim() || !product.price || !product.taxGroup) {
            alert("Please fill in all required fields!");
            return;
        }
        
        if(!productNamePattern.test(product.name.trim())) {
            alert("Product name has illegal characters!");
            return;
        }

        if(!descriptionPattern.test(product.description.trim())) {
            alert("Product description has illegal characters!");
            return;
        }

        if(product.variationGroups.length) {
            for (let group of product.variationGroups) {
                if(!group.variations.length) {
                    alert("Please add variation to the variation group or delete the group!");
                    return
                }
            }
        }

        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include", // important for cookies
                body: JSON.stringify(product)
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Failed to update product");
                return;
            }

            console.log("Product updated:", data.product);
            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
        }
    }

    const closeGroupNameSubmit = () => {
        setShowVarGroupNameInput(false);
        setNewGroupName("");
    }

    // Add a variation group
    const addVariationGroup = () => {
        const variationGroupNamePattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;

        if (!newGroupName.trim()) return; 

        if(!variationGroupNamePattern.test(newGroupName.trim())) {
            alert("Variation group name has illegal characters!");
            return;
        }

        setProduct((prev) => ({
            ...prev,
            variationGroups: [
                ...prev.variationGroups,
                {
                    groupName: newGroupName.trim(),
                    variations: []
                }
            ]
        }));
        setNewGroupName("");
        setShowVarGroupNameInput(false);
    };

    // Delete a variation group
    const deleteVariationGroup = (index) => {
        setProduct((prev) => ({
            ...prev,
            variationGroups: prev.variationGroups.filter((_, i) => i !== index)
        }));
    };

    // Add a variation to a group
    const addVariation = (groupIndex) => {
        const variationNamePattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;

        const input = newVariationInputs[groupIndex];
        if (!input?.name?.trim() || !input?.priceModifier?.trim()) {
            alert("Please fill in all required variation fields!");
            return;
        }

        if(!variationNamePattern.test(input.name.trim())) {
            alert("Variation name has illegal characters!");
            return;
        }
        
        setProduct((prev) => ({
            ...prev,
            variationGroups: prev.variationGroups.map((group, i) => {
                if (i !== groupIndex) return group;

                return {
                    ...group,
                    variations: [
                        ...group.variations,
                        { variationName: input.name.trim(), priceModifier: parseFloat(input.priceModifier) }
                    ]
                };
            })
        }));

        setNewVariationInputs((prev) => ({
            ...prev,
            [groupIndex]: { name: "", priceModifier: "" }
        }));
    };

    // Delete a variation
    const deleteVariation = (groupIndex, variationIndex) => {
        setProduct((prev) => ({
            ...prev,
            variationGroups: prev.variationGroups.map((group, i) => {
                if (i !== groupIndex) return group;   
                return {
                    ...group,
                    variations: group.variations.filter((_, j) => j !== variationIndex)
                };
            })
        }));
    };

    useEffect(() => {
        // Close the dropdown when clicking outside
        const handleClickOutsideDropdown = (event) => {
            if (
                dropdownRef.current && !dropdownRef.current.contains(event.target) &&
                buttonRef.current && !buttonRef.current.contains(event.target)
            ) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("click", handleClickOutsideDropdown);
        
        // Fetch tax groups from backend
        // fetch("/api/tax-groups")
        //     .then(res => res.json())
        //     .then(data => setTaxGroups(data))
        //     .catch(err => console.error("Failed to load tax groups", err));
        
        return () => document.removeEventListener("click", handleClickOutsideDropdown);
    }, []);

    useEffect(() => {
        // const fetchProduct = async () => {
        //     try {
        //         const response = await fetch(`/api/products/${id}`, {
        //             credentials: "include"
        //         });

        //         const data = await response.json();

        //         if (!response.ok) {
        //             throw new Error(data.error || "Failed to fetch product");
        //         }

        //         setProduct(data.product);
        //     } catch (err) {
        //         console.error(err);
        //         setError(err.message);
        //     } finally {
        //         setLoading(false);
        //     }
        // };

        // fetchProduct();
    }, [id]);

    useEffect(() => {
        if (!showVarGroupNameInput) return;

        const handleClickOutsideVarGroupInputPopup = (event) => {
            if (varGroupNameInputRef.current && !varGroupNameInputRef.current.contains(event.target)) {
                closeGroupNameSubmit();
            }
        };

        document.addEventListener("click", handleClickOutsideVarGroupInputPopup);

        return () => document.removeEventListener("click", handleClickOutsideVarGroupInputPopup);
    }, [showVarGroupNameInput]);

    if (loading) return <div className="flex items-center justify-center h-screen text-2xl font-semibold">Loading products...</div>;
    if (error) return <p>Error: {error}</p>;

    return (
        <div>
            <BackButton />

            <div className="flex justify-between items-center p-4 px-10">
                <div>Product Creation</div>

                <div className="flex space-x-4">
                    {/* Disable/Enable Button */}
                    <div className="relative inline-block text-left">
                        {product.status === "AVAILABLE" ?
                            <button
                                ref={buttonRef}
                                onClick={handleDisable}
                                className="bg-red-600 hover:bg-red-700 active:bg-red-800 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black flex items-center"
                            >
                                Disable{" "}
                                <span
                                    className="ml-8 cursor-pointer"
                                    onClick={toggleDropdown}
                                >
                                    &gt;
                                </span>
                            </button>
                            :
                            <button
                                ref={buttonRef}
                                onClick={handleEnable}
                                className="bg-green-200 hover:bg-green-300 active:bg-green-400 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black flex items-center"
                            >
                                Enable{" "}
                                <span
                                    className="ml-8 cursor-pointer"
                                    onClick={toggleDropdown}
                                >
                                    &gt;
                                </span>
                            </button>
                        }

                        {isDropdownOpen && (
                            <div
                                ref={dropdownRef}
                                className="absolute right-0 mt-2 w-48 bg-white border-2 border-black rounded-lg shadow-lg"
                            >
                                <button
                                    onClick={handleRemove}
                                    className="w-full text-red-600 font-semibold px-4 py-2 text-left bg-white rounded-lg hover:bg-gray-100 transition"
                                >
                                    Remove
                                </button>
                            </div>
                        )}
                    </div>


                    <button onClick={handleSaveProduct} className="bg-green-600 hover:bg-green-700 active:bg-green-800 text-black font-semibold px-6 py-2 rounded-lg transition border-2 border-black cursor-pointer">
                        Save
                    </button>
                </div>
            </div>

            <div className="flex space-x-2 w-full px-10 mb-5">
                <input
                    type="text"
                    className="w-78/100 px-3 py-2 border-2 border-black rounded-none"
                    placeholder="Name*"
                    value={product.name}
                    onChange={(e) => setProduct({ ...product, name: e.target.value })}
                />
                
                <input
                    type="number"
                    min={0.01}
                    step={0.01}
                    className="w-1/10 px-3 py-2 border-2 border-black rounded-none"
                    placeholder="Price*"
                    value={product.price}
                    onChange={(e) => setProduct({ ...product, price: e.target.value === "" ? "" : parseFloat(e.target.value) })}
                />
                
                <select onChange={(e) => setProduct({ ...product, taxGroup: e.target.value })} value={product.taxGroup} className="w-12/100 px-3 py-2 border-2 border-black rounded-none">
                    <option value="" disabled hidden>
                        Tax Group*
                    </option>
                    {taxGroups.map((tg) => (
                        <option key={tg.id} value={tg.id}>{tg.name}</option>
                    ))}
                </select>
            </div>

            <div className="flex space-x-2 w-full px-10 mb-5">
                <input
                    type="text"
                    placeholder="Description"
                    className="w-full px-3 py-10 border-2 border-black rounded-none"
                    value={product.description}
                    onChange={(e) => setProduct({ ...product, description: e.target.value })}
                />
            </div>


            <div className="px-10">
                {product.variationGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className="bg-gray-300 p-6 relative rounded-none w-full relative mb-5 px-10">
                    
                        {/* Top-right red X */}
                        <button onClick={() => deleteVariationGroup(groupIndex)}className="absolute -top-1 right-2 text-red-600 font-bold text-5xl hover:text-red-700">
                            &times;
                        </button>

                        <div className="mb-4">
                            <p className="font-semibold text-black">{group.groupName}:</p>
                        </div>


                        <div className="flex items-center space-x-2 w-full -mb-2">
                            <div className="flex-1 px-3 py-2 text-black font-bold focus:outline-none">
                                Variation
                            </div>

                            <div className="w-1/5 px-3 py-2 text-black font-bold focus:outline-none">
                                Price Modifier
                            </div>
                        </div>
                        
                        <div className="flex flex-col space-y-3 mb-4">
                            {group.variations.map((v, variationIndex) => (
                                <div key={variationIndex} className="flex items-center space-x-2 w-full mb-2">
                                    <div className="flex-1 px-5 py-2 text-black focus:outline-none">
                                        {v.variationName}
                                    </div>

                                    <div className="w-1/5 px-15 py-2 text-black focus:outline-none">
                                        + {v.priceModifier}
                                    </div>

                                    <button onClick={() => deleteVariation(groupIndex, variationIndex)} className="text-red-600 font-bold text-5xl hover:text-red-700 align-middle -mt-3">
                                        &times;
                                    </button>
                                </div>
                            ))}
                            <div className="flex items-center space-x-2 w-full mb-4">

                                <input
                                    type="text"
                                    placeholder="Variation1*"
                                    className="flex-1 px-3 py-2 bg-white text-black border-2 border-black rounded-none focus:outline-none"
                                    value={newVariationInputs[groupIndex]?.name || ""}
                                    onChange={(e) => setNewVariationInputs((prev) => ({
                                        ...prev,
                                        [groupIndex]: {
                                            ...prev[groupIndex],
                                            name: e.target.value
                                        }
                                    }))}
                                />
                                
                                <input
                                    type="number"
                                    placeholder="Price Modifier*"
                                    min={0}
                                    step={0.1}
                                    className="w-1/5 px-3 py-2 bg-white text-black border-2 border-black rounded-none focus:outline-none"
                                    value={newVariationInputs[groupIndex]?.priceModifier || ""}
                                    onChange={(e) => setNewVariationInputs((prev) => ({
                                        ...prev,
                                        [groupIndex]: {
                                            ...prev[groupIndex],
                                            priceModifier: e.target.value
                                        }
                                    }))}
                                />
                                
                                {/* X button after second input */}
                                {/* <button className="text-red-600 font-bold text-5xl hover:text-red-700 align-middle -mt-3">
                                    &times;
                                </button> */}
                            </div>
                        </div>
                        

                        <button onClick={() => addVariation(groupIndex)} className="w-full bg-gray-200 hover:bg-gray-400 text-gray-800 font-semibold px-4 py-3 rounded transition border-2 shadow-md">
                            + Add Variation
                        </button>
                    </div>
                ))}
            </div>

            <div className="w-full px-10">
                <button onClick={(e) => {
                    e.stopPropagation(); // Prevent the outside click handler
                    setShowVarGroupNameInput(true);
                }}
                className="w-full border-2 border-black bg-orange-100 text-black font-semibold px-4 py-3 rounded-md hover:bg-orange-200 transition duration-300">
                    + Add Variation Group
                </button>
            </div>

            {showVarGroupNameInput && (
                <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
                    <div ref={varGroupNameInputRef} className="bg-white w-full max-w-md mx-4 rounded-2xl p-6 shadow-xl">
                        <h2 className="text-xl font-semibold mb-4">New Variation Group</h2>

                        <input
                            type="text"
                            placeholder="Enter variation group name"
                            className="w-full border border-gray-300 rounded-xl p-3 mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                        />

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={closeGroupNameSubmit}
                                className="px-4 py-2 rounded-xl border border-gray-300 hover:bg-gray-500 transition duration-300"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={() => addVariationGroup()}
                                className="px-4 py-2 rounded-xl bg-green-600 text-white hover:bg-green-800 transition duration-300"
                            >
                                Add
                            </button>
                        </div>
                    </div>
                </div>
            )};
            
        </div>
    )
}

export default ProductEditPage;