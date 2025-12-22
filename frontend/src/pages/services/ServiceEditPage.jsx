import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect, useRef, useMemo } from "react";
import { Plus, X, Settings, Tag, Save, ArrowLeft, AlertCircle, AlertTriangle, Info, XCircle, Trash2, Edit, Check, Eye, EyeOff } from "lucide-react";

import { BackButton } from "../../components/BackButton";

function ServiceEditPage({ user }) {
    const { id } = useParams();

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();
    const varGroupNameInputRef = useRef(null);

    const [newGroupName, setNewGroupName] = useState("");
    const [showVarGroupNameInput, setShowVarGroupNameInput] = useState(false);
    const [showDiscardModal, setShowDiscardModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [showRemoveConfirmModal, setShowRemoveConfirmModal] = useState(false);
    const [validationMessage, setValidationMessage] = useState("");
    const [validationTitle, setValidationTitle] = useState("");
    const [validationType, setValidationType] = useState("error");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [originalProduct, setOriginalProduct] = useState(null); 


    const [newVariationInputs, setNewVariationInputs] = useState({});
    const [editingVariation, setEditingVariation] = useState(null); // { groupIndex, variationIndex }

    const [product, setProduct] = useState({
        name: "",
        description: "",
        price: "",
        taxRateId: "",
        status: "AVAILABLE",
        variationGroups: []
    })

    const [taxGroups, setTaxGroups] = useState([]);

    const [employees, setEmployees] = useState([]);

    const normalizeVariationGroups = (groups) => {
        if (!groups) return [];
        return groups.map(group => ({
            ...group,
            variations: (group.variations || []).map(v => ({
                ...v,
                priceModifier: parseFloat(v.priceModifier)
            }))
        }));
    };

    const hasUnsavedChanges = useMemo(() => {
        if (!originalProduct) return false;
        
        const normalizedCurrent = normalizeVariationGroups(product.variationGroups);
        const normalizedOriginal = normalizeVariationGroups(originalProduct.variationGroups);

        return (
            product.name !== originalProduct.name ||
            product.description !== originalProduct.description ||
            parseFloat(product.price) !== parseFloat(originalProduct.price) ||
            product.taxRateId !== originalProduct.taxRateId ||
            product.status !== originalProduct.status ||
            JSON.stringify(normalizedCurrent) !== JSON.stringify(normalizedOriginal)
        );
    }, [product, originalProduct]);

    const handleBackClick = () => {
        if (hasUnsavedChanges) {
            setShowDiscardModal(true);
        } else {
            navigate(-1);
        }
    };

    const handleRemoveClick = () => {
        setShowRemoveConfirmModal(true);
    };

    const handleConfirmRemove = async () => {
        setShowRemoveConfirmModal(false);
        await handleStatusChange("REMOVED");
    };

    const handleDiscardAndGoBack = () => {
        setShowDiscardModal(false);
        navigate(-1);
    };

    const showValidationPopup = (title, message, type = "error") => {
        setValidationTitle(title);
        setValidationMessage(message);
        setValidationType(type);
        setShowValidationModal(true);
    };

    const handleStatusChange = async (newStatus) => {
        setIsSubmitting(true);
        const productWithChangedState = { ...product, status: newStatus };
        
        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(productWithChangedState)
            });

            const data = await response.json();

            if (!response.ok) {
                showValidationPopup(
                    "Status Change Failed",
                    data.error || `Failed to change service status to ${newStatus.toLowerCase()}`,
                    "error"
                );
                return;
            }

            // Navigate back after successful status change
            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
            showValidationPopup(
                "Network Error",
                "An error occurred while updating service status. Please check your connection and try again.",
                "error"
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveProduct = async () => {
        const productNamePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u
        const descriptionPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;

        // Check required fields
        const missingFields = [];
        if (!product.name.trim()) missingFields.push("Service Name");
        if (!product.price) missingFields.push("Price");
        if (!product.taxRateId) missingFields.push("Tax Group");

        if (missingFields.length > 0) {
            showValidationPopup(
                "Missing Required Fields",
                `Please fill in the following required fields:\n${missingFields.map(field => `• ${field}`).join('\n')}`,
                "error"
            );
            return;
        }

        // Check for negative product price
        const productPrice = parseFloat(product.price);
        if (productPrice < 0) {
            showValidationPopup(
                "Invalid Price",
                "Service price cannot be negative. Please enter a positive value.",
                "error"
            );
            return;
        }
        
        if(!productNamePattern.test(product.name.trim())) {
            showValidationPopup(
                "Invalid Service Name",
                "Service name contains illegal characters or formatting. Please use only letters, numbers, spaces, &, -, _, and . characters.",
                "error"
            );
            return;
        }

        if(!descriptionPattern.test(product.description.trim())) {
            showValidationPopup(
                "Invalid Description",
                "Description contains illegal characters. Please use only letters, numbers, spaces, and basic punctuation.",
                "error"
            );
            return;
        }

        // Check variation groups
        const emptyGroups = [];
        product.variationGroups.forEach((group, index) => {
            if (!group.variations.length) {
                emptyGroups.push(group.group || group.groupName || `Group ${index + 1}`);
            }
        });

        if (emptyGroups.length > 0) {
            showValidationPopup(
                "Empty Variation Groups",
                `The following variation groups have no variations:\n${emptyGroups.map(group => `• ${group}`).join('\n')}\n\nPlease add variations to these groups or delete them.`,
                "warning"
            );
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetch(`/api/products/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify(product)
            });

            const data = await response.json();

            if (!response.ok) {
                showValidationPopup(
                    "Save Failed",
                    data.error || "Failed to update service. Please try again.",
                    "error"
                );
                return;
            }

            navigate(-1);
        } catch (err) {
            console.error("Error:", err);
            showValidationPopup(
                "Network Error",
                "An error occurred while saving. Please check your connection and try again.",
                "error"
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    const closeGroupNameSubmit = () => {
        setShowVarGroupNameInput(false);
        setNewGroupName("");
    }

    // Add a variation group
    const addVariationGroup = () => {
        const variationGroupNamePattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;

        if (!newGroupName.trim()) {
            showValidationPopup(
                "Empty Group Name",
                "Please enter a name for the variation group.",
                "error"
            );
            return;
        } 

        if(!variationGroupNamePattern.test(newGroupName.trim())) {
            showValidationPopup(
                "Invalid Group Name",
                "Variation group name contains illegal characters. Please use only letters, numbers, spaces, -, _, and & characters.",
                "error"
            );
            return;
        }

        setProduct((prev) => ({
            ...prev,
            variationGroups: [
                ...prev.variationGroups,
                {
                    group: newGroupName.trim(),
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
        
        // Check required fields
        if (!input?.option?.trim() || !input?.priceModifier?.trim()) {
            showValidationPopup(
                "Missing Variation Fields",
                "Please fill in both variation name and price modifier.",
                "error"
            );
            return;
        }

        // Check for negative price modifier
        const priceModifier = parseFloat(input.priceModifier);
        if (priceModifier < 0) {
            showValidationPopup(
                "Invalid Price",
                "Price modifier cannot be negative. Please enter a positive value or zero.",
                "error"
            );
            return;
        }

        if(!variationNamePattern.test(input.option.trim())) {
            showValidationPopup(
                "Invalid Variation Name",
                "Variation name contains illegal characters. Please use only letters, numbers, spaces, -, _, and & characters.",
                "error"
            );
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
                        { option: input.option.trim(), priceModifier: priceModifier }
                    ]
                };
            })
        }));

        setNewVariationInputs((prev) => ({
            ...prev,
            [groupIndex]: { option: "", priceModifier: "" }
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

    // Start editing a variation
    const startEditingVariation = (groupIndex, variationIndex) => {
        const group = product.variationGroups[groupIndex];
        const variation = group.variations[variationIndex];
        setEditingVariation({
            groupIndex,
            variationIndex,
            option: variation.option,
            priceModifier: variation.priceModifier.toString()
        });
    };

    // Save edited variation
    const saveEditedVariation = () => {
        if (!editingVariation) return;

        const { groupIndex, variationIndex, option, priceModifier } = editingVariation;
        
        if (!option.trim() || !priceModifier.trim()) {
            showValidationPopup(
                "Missing Fields",
                "Please fill in both variation name and price modifier.",
                "error"
            );
            return;
        }

        // Check for negative price modifier
        const priceModifierNum = parseFloat(priceModifier);
        if (priceModifierNum < 0) {
            showValidationPopup(
                "Invalid Price",
                "Price modifier cannot be negative. Please enter a positive value or zero.",
                "error"
            );
            return;
        }

        const variationNamePattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
        if(!variationNamePattern.test(option.trim())) {
            showValidationPopup(
                "Invalid Variation Name",
                "Variation name contains illegal characters. Please use only letters, numbers, spaces, -, _, and & characters.",
                "error"
            );
            return;
        }

        setProduct((prev) => ({
            ...prev,
            variationGroups: prev.variationGroups.map((group, i) => {
                if (i !== groupIndex) return group;
                return {
                    ...group,
                    variations: group.variations.map((v, j) => {
                        if (j !== variationIndex) return v;
                        return {
                            option: option.trim(),
                            priceModifier: priceModifierNum
                        };
                    })
                };
            })
        }));

        setEditingVariation(null);
    };

    // Cancel editing
    const cancelEditing = () => {
        setEditingVariation(null);
    };

    const fetchTaxes = async () => {
        try {
            const res = await fetch('/api/taxes', {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch taxes');
            }
            
            const data = await res.json();
            setTaxGroups(data.taxes || []);
        } catch (error) {
            console.error('Error fetching taxes:', error);
            showValidationPopup(
                "Failed to Load Taxes",
                "Could not load tax groups. Please refresh the page and try again.",
                "error"
            );
        }
    };

    const fetchEmployees = async () => {
        try {
            const res = await fetch(`/api/business/${user.employerBusiness.id}/users`, {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error("Failed to fetch business's employees");
            }
            
            const data = await res.json();
            setEmployees(data.users || []);
        } catch (error) {
            console.error("Error fetching business's employees:", error);
            showValidationPopup(
                "Failed to Load Business's employees",
                "Could not load business's employees. Please refresh the page and try again.",
                "error"
            );
        }
    };

    // Handle browser back button/refresh
    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const response = await fetch(`/api/products/${id}`, {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Failed to fetch service");
                }

                const productData = data.product;
                if (productData.variationGroups) {
                    productData.variationGroups = productData.variationGroups.map(group => ({
                        ...group,
                        variations: group.variations?.map(v => ({
                            ...v,
                            priceModifier: typeof v.priceModifier === 'string' 
                                ? parseFloat(v.priceModifier) 
                                : v.priceModifier
                        })) || []
                    }));
                }

                setProduct(productData);
                setOriginalProduct(productData);
            } catch (err) {
                console.error(err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    useEffect(() => {
        fetchEmployees();
        fetchTaxes();
    }, []);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const response = await fetch(`/api/products/${id}`, {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || "Failed to fetch service");
                }

                setProduct(data.product);
            } catch (err) {
                console.error(err);
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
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

    const getValidationIcon = () => {
        switch (validationType) {
            case "error":
                return <XCircle className="w-8 h-8 text-red-400" />;
            case "warning":
                return <AlertTriangle className="w-8 h-8 text-yellow-400" />;
            case "info":
                return <Info className="w-8 h-8 text-blue-400" />;
            default:
                return <AlertCircle className="w-8 h-8 text-slate-400" />;
        }
    };

    const getValidationColor = () => {
        switch (validationType) {
            case "error":
                return "from-red-500/20 to-red-600/20 border-red-500/30";
            case "warning":
                return "from-yellow-500/20 to-yellow-600/20 border-yellow-500/30";
            case "info":
                return "from-blue-500/20 to-blue-600/20 border-blue-500/30";
            default:
                return "from-slate-500/20 to-slate-600/20 border-slate-500/30";
        }
    };

    const getButtonColor = () => {
        switch (validationType) {
            case "error":
                return "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700";
            case "warning":
                return "bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700";
            case "info":
                return "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700";
            default:
                return "bg-gradient-to-r from-slate-500 to-slate-600 hover:from-slate-600 hover:to-slate-700";
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white mb-4"></div>
                    <p className="text-slate-300 text-lg">Loading service...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900 flex items-center justify-center">
                <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl px-8 py-6 max-w-md text-center">
                    <p className="text-red-400 font-semibold text-lg mb-2">Error loading service</p>
                    <p className="text-slate-300">{error}</p>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-4 px-6 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 via-slate-800 to-slate-900">
            <div className="max-w-6xl mx-auto px-8 py-6">
                <button
                    onClick={handleBackClick}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Services
                </button>

                {/* Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white">Edit Service</h1>
                        <p className="text-slate-300 mt-1">Update your service details</p>
                        <div className="flex items-center gap-3 mt-2">
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-lg ${
                                product.status === "AVAILABLE" 
                                    ? "bg-green-500/20 border border-green-400/30" 
                                    : product.status === "UNAVAILABLE"
                                    ? "bg-yellow-500/20 border border-yellow-400/30"
                                    : "bg-red-500/20 border border-red-400/30"
                            }`}>
                                {product.status === "AVAILABLE" ? (
                                    <Eye className="w-3 h-3 text-green-300" />
                                ) : product.status === "UNAVAILABLE" ? (
                                    <EyeOff className="w-3 h-3 text-yellow-300" />
                                ) : (
                                    <Trash2 className="w-3 h-3 text-red-300" />
                                )}
                                <span className={`text-xs font-medium ${
                                    product.status === "AVAILABLE" 
                                        ? "text-green-300" 
                                        : product.status === "UNAVAILABLE"
                                        ? "text-yellow-300"
                                        : "text-red-300"
                                }`}>
                                    {product.status === "AVAILABLE" ? "Active" : 
                                     product.status === "UNAVAILABLE" ? "Disabled" : 
                                     "Removed"}
                                </span>
                            </div>
                            {hasUnsavedChanges && (
                                <div className="inline-flex items-center gap-2 bg-yellow-500/20 border border-yellow-400/30 rounded-lg px-3 py-1">
                                    <AlertCircle className="w-3 h-3 text-yellow-300" />
                                    <span className="text-yellow-300 text-xs font-medium">You have unsaved changes</span>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                        <div className="flex gap-2">
                            {product.status === "AVAILABLE" ? (
                                <button
                                    onClick={() => handleStatusChange("UNAVAILABLE")}
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold px-5 py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <EyeOff className="w-4 h-4" />
                                    Disable
                                </button>
                            ) : product.status === "UNAVAILABLE" ? (
                                <button
                                    onClick={() => handleStatusChange("AVAILABLE")}
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-5 py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Eye className="w-4 h-4" />
                                    Enable
                                </button>
                            ) : null}
                            
                            {product.status !== "REMOVED" && (
                                <button
                                    onClick={handleRemoveClick}
                                    disabled={isSubmitting}
                                    className="flex items-center gap-2 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white font-semibold px-5 py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Remove
                                </button>
                            )}
                        </div>
                        
                        <button 
                            onClick={handleSaveProduct}
                            disabled={isSubmitting}
                            className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-green-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Basic Information Card */}
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 mb-6">
                    <h2 className="text-xl font-semibold text-white mb-4">Basic Information</h2>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Service Name*
                            </label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                                placeholder="Enter service name"
                                value={product.name}
                                onChange={(e) => setProduct({ ...product, name: e.target.value })}
                            />
                        </div>
                        
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Price*
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    min={0.01}
                                    step={0.01}
                                    className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    placeholder="0.00"
                                    value={product.price}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        // Prevent negative numbers and allow empty string
                                        if (value === "" || parseFloat(value) >= 0) {
                                            setProduct({ ...product, price: value === "" ? "" : parseFloat(value) });
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        // Prevent minus key
                                        if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                                            e.preventDefault();
                                        }
                                    }}
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">€</div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Tax Group*
                            </label>
                            <select 
                                onChange={(e) => setProduct({ ...product, taxRateId: e.target.value })} 
                                value={product.taxRateId} 
                                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition cursor-pointer"
                            >
                                <option value="" className="bg-slate-800">Select tax group</option>
                                {taxGroups.map((tg) => (
                                    <option key={tg.id} value={tg.id} className="bg-slate-800">{tg.title} - {tg.value}%</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2">
                                Employee*
                            </label>
                            <select 
                                onChange={(e) => setProduct({ ...product, performedById: e.target.value })} 
                                value={product.performedById} 
                                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition cursor-pointer"
                            >
                                <option value="" className="bg-slate-800">Select employee</option>
                                {employees.map((employee) => (
                                    <option key={employee.id} value={employee.id} className="bg-slate-800">{employee.name} {employee.surname}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                            Description
                        </label>
                        <textarea
                            placeholder="Enter service description"
                            className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition min-h-[120px] resize-none"
                            value={product.description}
                            onChange={(e) => setProduct({ ...product, description: e.target.value })}
                        />
                        <p className="text-slate-400 text-xs mt-2">{product.description?.length || 0}/500 characters</p>
                    </div>
                </div>

                {/* Variation Groups */}
                <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 mb-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h2 className="text-xl font-semibold text-white">Variation Groups</h2>
                            <p className="text-slate-300 text-sm mt-1">Manage service options (e.g., Type, Gender)</p>
                        </div>
                        
                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowVarGroupNameInput(true);
                            }}
                            className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold px-5 py-2.5 rounded-lg transition"
                        >
                            <Plus className="w-4 h-4" />
                            Add Variation Group
                        </button>
                    </div>

                    {product.variationGroups?.length === 0 ? (
                        <div className="bg-white/5 border border-white/10 rounded-xl p-8 text-center">
                            <Settings className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                            <p className="text-slate-300 font-medium mb-2">No variation groups yet</p>
                            <p className="text-slate-400 text-sm">Add variation groups to create service options like types or genders</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {product.variationGroups?.map((group, groupIndex) => (
                                <div key={groupIndex} className="bg-white/5 border border-white/10 rounded-xl p-5 relative">
                                    {/* Delete group button */}
                                    <button 
                                        onClick={() => deleteVariationGroup(groupIndex)}
                                        className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white shadow-lg transition"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>

                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-600/20 border border-blue-400/30 flex items-center justify-center">
                                                <Settings className="w-5 h-5 text-blue-300" />
                                            </div>
                                            <h3 className="text-lg font-semibold text-white">{group.group || group.groupName}</h3>
                                        </div>
                                        
                                        <div className="text-slate-400 text-sm">
                                            {group.variations?.length || 0} variation{(group.variations?.length || 0) !== 1 ? 's' : ''}
                                        </div>
                                    </div>

                                    {/* Variations list */}
                                    {group.variations?.length > 0 && (
                                        <div className="mb-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {group.variations.map((v, variationIndex) => {
                                                const isEditing = editingVariation?.groupIndex === groupIndex && 
                                                                editingVariation?.variationIndex === variationIndex;
                                                
                                                // Ensure priceModifier is a number
                                                const priceModifier = typeof v.priceModifier === 'string' 
                                                    ? parseFloat(v.priceModifier) 
                                                    : v.priceModifier;
                                                
                                                return (
                                                    <div 
                                                        key={variationIndex} 
                                                        className="flex items-center justify-between bg-slate-700/30 border border-slate-500/30 rounded-lg px-4 py-3"
                                                    >
                                                        {isEditing ? (
                                                            <>
                                                                <div className="flex-1 flex gap-2">
                                                                    <input
                                                                        type="text"
                                                                        className="flex-1 px-2 py-1 bg-slate-600/50 border border-slate-500/30 rounded text-white text-sm focus:outline-none focus:border-slate-400"
                                                                        value={editingVariation.option}
                                                                        onChange={(e) => setEditingVariation(prev => ({
                                                                            ...prev,
                                                                            option: e.target.value
                                                                        }))}
                                                                        autoFocus
                                                                    />
                                                                    <input
                                                                        type="number"
                                                                        min={0}
                                                                        step={0.1}
                                                                        className="w-24 px-2 py-1 bg-slate-600/50 border border-slate-500/30 rounded text-white text-sm focus:outline-none focus:border-slate-400 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                                                        value={editingVariation.priceModifier}
                                                                        onChange={(e) => {
                                                                            const value = e.target.value;
                                                                            // Prevent negative numbers
                                                                            if (value === "" || parseFloat(value) >= 0) {
                                                                                setEditingVariation(prev => ({
                                                                                    ...prev,
                                                                                    priceModifier: value
                                                                                }));
                                                                            }
                                                                        }}
                                                                        onKeyDown={(e) => {
                                                                            // Prevent minus key
                                                                            if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                                                                                e.preventDefault();
                                                                            }
                                                                        }}
                                                                    />
                                                                    <span className="text-slate-400 text-sm self-center">€</span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <button 
                                                                        onClick={saveEditedVariation}
                                                                        className="text-green-400 hover:text-green-300 transition p-1"
                                                                    >
                                                                        <Check className="w-4 h-4" />
                                                                    </button>
                                                                    <button 
                                                                        onClick={cancelEditing}
                                                                        className="text-red-400 hover:text-red-300 transition p-1"
                                                                    >
                                                                        <X className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-6 h-6 rounded-md bg-slate-600/50 flex items-center justify-center">
                                                                        <Tag className="w-3 h-3 text-slate-300" />
                                                                    </div>
                                                                    <span className="text-white font-medium">{v.option}</span>
                                                                </div>
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-green-300 font-semibold">
                                                                        +{Number(priceModifier).toFixed(2)} €
                                                                    </span>
                                                                    <div className="flex items-center gap-2">
                                                                        <button 
                                                                            onClick={() => startEditingVariation(groupIndex, variationIndex)}
                                                                            className="text-blue-400 hover:text-blue-300 transition p-1"
                                                                        >
                                                                            <Edit className="w-4 h-4" />
                                                                        </button>
                                                                        <button 
                                                                            onClick={() => deleteVariation(groupIndex, variationIndex)}
                                                                            className="text-red-400 hover:text-red-300 transition p-1"
                                                                        >
                                                                            <X className="w-4 h-4" />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Add variation form */}
                                    <div className="bg-slate-700/30 border border-slate-500/30 rounded-lg p-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                            <div>
                                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                                    Variation Name*
                                                </label>
                                                <input
                                                    type="text"
                                                    placeholder="Enter variation name"
                                                    className="w-full px-4 py-2 bg-slate-600/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                                                    value={newVariationInputs[groupIndex]?.option || ""}
                                                    onChange={(e) => setNewVariationInputs((prev) => ({
                                                        ...prev,
                                                        [groupIndex]: {
                                                            ...prev[groupIndex],
                                                            option: e.target.value
                                                        }
                                                    }))}
                                                />
                                            </div>
                                            
                                            <div>
                                                <label className="block text-sm font-medium text-slate-300 mb-2">
                                                    Price Modifier*
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type="number"
                                                        placeholder="0.00"
                                                        min={0}
                                                        step={0.1}
                                                        className="w-full px-4 py-2 bg-slate-600/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                                        value={newVariationInputs[groupIndex]?.priceModifier || ""}
                                                        onChange={(e) => {
                                                            const value = e.target.value;
                                                            // Prevent negative numbers and allow empty string
                                                            if (value === "" || parseFloat(value) >= 0) {
                                                                setNewVariationInputs((prev) => ({
                                                                    ...prev,
                                                                    [groupIndex]: {
                                                                        ...prev[groupIndex],
                                                                        priceModifier: value
                                                                    }
                                                                }));
                                                            }
                                                        }}
                                                        onKeyDown={(e) => {
                                                            // Prevent minus key
                                                            if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                                                                e.preventDefault();
                                                            }
                                                        }}
                                                    />
                                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">€</div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <button 
                                            onClick={() => addVariation(groupIndex)}
                                            className="w-full flex items-center justify-center gap-2 bg-slate-600/50 hover:bg-slate-600 border border-slate-500/30 text-slate-200 font-medium px-4 py-2.5 rounded-lg transition"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Add Variation to {group.group || group.groupName}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Required fields note */}
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <p className="text-blue-300 font-medium mb-1">Required Fields</p>
                            <p className="text-blue-400/80 text-sm">
                                Fields marked with * are required. Make sure to fill them before saving.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Variation Group Name Modal */}
            {showVarGroupNameInput && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                    <div 
                        ref={varGroupNameInputRef}
                        className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6"
                    >
                        <h2 className="font-bold text-xl text-white text-center mb-2">
                            New Variation Group
                        </h2>
                        <p className="text-slate-300 text-sm text-center mb-6">
                            Enter a name for the variation group (e.g., Type, Gender)
                        </p>

                        <div className="mb-6">
                            <input
                                type="text"
                                placeholder="Enter variation group name"
                                className="w-full px-4 py-3 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white text-lg font-medium focus:outline-none focus:border-slate-400 transition"
                                value={newGroupName}
                                onChange={(e) => setNewGroupName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && addVariationGroup()}
                                autoFocus
                            />
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={closeGroupNameSubmit}
                                className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={addVariationGroup}
                                className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                            >
                                Add Group
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Discard Changes Modal */}
            {showDiscardModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-yellow-500/20 flex items-center justify-center">
                            <AlertTriangle className="w-6 h-6 text-yellow-400" />
                        </div>
                        
                        <h2 className="text-xl font-semibold text-white text-center mb-2">
                            Unsaved Changes
                        </h2>
                        
                        <p className="text-slate-300 text-center mb-6">
                            You have unsaved changes. Are you sure you want to leave? All changes will be lost.
                        </p>

                        <div className="bg-white/5 rounded-lg p-4 mb-6">
                            <p className="text-slate-300 text-sm font-medium mb-2">Changes that will be lost:</p>
                            <ul className="text-slate-400 text-sm space-y-1">
                                {/* Only show fields that actually changed */}
                                {product.name !== originalProduct?.name && (
                                    <li className="flex items-center gap-2">
                                        • Service name: 
                                        {originalProduct?.name ? (
                                            <>
                                                <span className="text-red-300 line-through">{originalProduct.name}</span>
                                                <span className="text-green-300">→ {product.name}</span>
                                            </>
                                        ) : (
                                            <span className="text-green-300">{product.name}</span>
                                        )}
                                    </li>
                                )}
                                {product.price !== originalProduct?.price && (
                                    <li className="flex items-center gap-2">
                                        • Price: 
                                        {originalProduct?.price ? (
                                            <>
                                                <span className="text-red-300 line-through">{originalProduct.price} €</span>
                                                <span className="text-green-300">→ {product.price} €</span>
                                            </>
                                        ) : (
                                            <span className="text-green-300">{product.price} €</span>
                                        )}
                                    </li>
                                )}
                                {product.taxRateId !== originalProduct?.taxRateId && (
                                    <li className="flex items-center gap-2">
                                        • Tax group: 
                                        {originalProduct?.taxRateId ? (
                                            <>
                                                <span className="text-red-300 line-through">Selected</span>
                                                <span className="text-green-300">→ Changed</span>
                                            </>
                                        ) : (
                                            <span className="text-green-300">Selected</span>
                                        )}
                                    </li>
                                )}
                                {product.description !== originalProduct?.description && (
                                    <li className="flex items-center gap-2">
                                        • Description: 
                                        {originalProduct?.description ? (
                                            <>
                                                <span className="text-red-300 line-through">({originalProduct.description.length} chars)</span>
                                                <span className="text-green-300">→ ({product.description?.length || 0} chars)</span>
                                            </>
                                        ) : (
                                            <span className="text-green-300">({product.description?.length || 0} chars)</span>
                                        )}
                                    </li>
                                )}
                                {/* Check for variation group changes */}
                                {(JSON.stringify(normalizeVariationGroups(product.variationGroups)) !== 
                                JSON.stringify(normalizeVariationGroups(originalProduct?.variationGroups))) && (
                                    <li className="flex items-center gap-2">
                                        • Variation groups: 
                                        <span className="text-green-300">Modified</span>
                                    </li>
                                )}
                            </ul>
                        </div>
                        
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowDiscardModal(false)}
                                className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                            >
                                Continue Editing
                            </button>
                            <button
                                onClick={handleDiscardAndGoBack}
                                className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                            >
                                Discard & Leave
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Remove Confirmation Modal */}
            {showRemoveConfirmModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center border border-red-400/30">
                            <Trash2 className="w-6 h-6 text-red-400" />
                        </div>
                        
                        <h2 className="text-xl font-semibold text-white text-center mb-2">
                            Remove Product
                        </h2>
                        
                        <p className="text-slate-300 text-center mb-6">
                            Are you sure you want to remove "{product.name}"? This product will no longer be visible to customers.
                        </p>
                        
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowRemoveConfirmModal(false)}
                                disabled={isSubmitting}
                                className="flex-1 px-5 py-3 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmRemove}
                                disabled={isSubmitting}
                                className="flex-1 px-5 py-3 font-semibold text-white transition rounded-lg bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 disabled:opacity-50"
                            >
                                {isSubmitting ? "Removing..." : "Remove"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Validation Modal */}
            {showValidationModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
                    <div className={`bg-gradient-to-br ${getValidationColor()} backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border p-6`}>
                        <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center">
                            {getValidationIcon()}
                        </div>
                        
                        <h2 className="text-xl font-semibold text-white text-center mb-4">
                            {validationTitle}
                        </h2>
                        
                        <div className="bg-white/5 rounded-lg p-4 mb-6">
                            <p className="text-slate-200 whitespace-pre-line text-sm leading-relaxed">
                                {validationMessage}
                            </p>
                        </div>
                        
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowValidationModal(false)}
                                className={`flex-1 px-5 py-3 font-semibold text-white transition rounded-lg ${getButtonColor()}`}
                            >
                                {validationType === "error" ? "OK" : 
                                 validationType === "warning" ? "Understand" : 
                                 "Got it"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ServiceEditPage;