import { useState, useEffect } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle, X, Building2 } from 'lucide-react';
import taxImage from '../images/tax.png';

function Taxes({ user }) {
    const [taxGroups, setTaxGroups] = useState([]);
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    
    const [showModal, setShowModal] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    
    const [editingTaxGroup, setEditingTaxGroup] = useState(null);
    const [selectedBusinessIds, setSelectedBusinessIds] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        value: '',
        effectiveFrom: '',
        effectiveTo: '',
        country: '',
        region: ''
    });

    useEffect(() => {
        fetchTaxes();
        if (user.role === 'BUSINESS_ADMIN') {
            fetchBusinesses();
        }
    }, []);

    useEffect(() => {
        if (showSuccessPopup) {
            const timer = setTimeout(() => {
                setShowSuccessPopup(false);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [showSuccessPopup]);

    const fetchBusinesses = async () => {
        try {
            const res = await fetch('/api/business', {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch businesses');
            }
            
            const data = await res.json();
            setBusinesses(data.businesses || []);
        } catch (error) {
            console.error('Error fetching businesses:', error);
            setError('Failed to load businesses');
        }
    };

    const fetchTaxes = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/taxes', {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch taxes');
            }
            
            const data = await res.json();
            const taxes = data.taxes || [];
            
            
            // Group taxes by their properties (same tax for different businesses)
            const grouped = {};
            taxes.forEach(tax => {
                // Normalize dates for consistent grouping
                const effectiveFrom = tax.effectiveFrom ? new Date(tax.effectiveFrom).toISOString().split('T')[0] : 'null';
                const effectiveTo = tax.effectiveTo ? new Date(tax.effectiveTo).toISOString().split('T')[0] : 'null';
                
                const key = `${tax.title}-${tax.value}-${tax.country}-${tax.region || 'null'}-${effectiveFrom}-${effectiveTo}`;
                
                
                if (!grouped[key]) {
                    grouped[key] = {
                        title: tax.title,
                        value: tax.value,
                        country: tax.country,
                        region: tax.region,
                        effectiveFrom: tax.effectiveFrom,
                        effectiveTo: tax.effectiveTo,
                        taxIds: [{ id: tax.id, businessId: tax.businessId }],
                        businessIds: [tax.businessId]
                    };
                } else {
                    // Only add if this businessId isn't already in the group
                    if (!grouped[key].businessIds.includes(tax.businessId)) {
                        grouped[key].taxIds.push({ id: tax.id, businessId: tax.businessId });
                        grouped[key].businessIds.push(tax.businessId);
                    } else {
                    }
                }
            });
            
            
            const groupedArray = Object.values(grouped);
            groupedArray.sort((a, b) => a.title.localeCompare(b.title));
            
            setTaxGroups(groupedArray);
        } catch (error) {
            console.error('Error fetching taxes:', error);
            setError('Failed to load taxes');
        } finally {
            setLoading(false);
        }
    };

    const showSuccess = (message) => {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    };

    const handleCreateNew = () => {
        setError('');
        setEditingTaxGroup(null);
        setFormData({
            title: '',
            value: '',
            effectiveFrom: '',
            effectiveTo: '',
            country: '',
            region: ''
        });
        
        if (user.role === 'BUSINESS_ADMIN' && businesses.length === 1) {
            setSelectedBusinessIds([businesses[0].id]);
        } else if (user.role === 'BUSINESS_ADMIN') {
            setSelectedBusinessIds([]);
        } else {
            setSelectedBusinessIds([user.businessId]);
        }
        
        setShowModal(true);
    };

    const handleTaxGroupClick = (taxGroup) => {
        setError('');
        setEditingTaxGroup(taxGroup);
        
        const businessIdsCopy = [...taxGroup.businessIds];
        setSelectedBusinessIds(businessIdsCopy);
        
        setFormData({
            title: taxGroup.title,
            value: taxGroup.value,
            effectiveFrom: taxGroup.effectiveFrom,
            effectiveTo: taxGroup.effectiveTo,
            country: taxGroup.country,
            region: taxGroup.region
        });
        setShowModal(true);
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const toggleBusinessSelection = (businessId) => {
        
        setSelectedBusinessIds(prev => {
            const newSelection = prev.includes(businessId)
                ? prev.filter(id => id !== businessId)
                : [...prev, businessId];
            
            return newSelection;
        });
    };

    const handleSave = async () => {
        
        if (selectedBusinessIds.length === 0) {
            setError('Please select at least one business');
            return;
        }
    
        setError('');
        setActionLoading(true);
        
        try {
            if (editingTaxGroup) {
                const currentBusinessIds = editingTaxGroup.businessIds;
                const toAdd = selectedBusinessIds.filter(id => !currentBusinessIds.includes(id));
                const toRemove = currentBusinessIds.filter(id => !selectedBusinessIds.includes(id));
                const toUpdate = currentBusinessIds.filter(id => selectedBusinessIds.includes(id));

    
                let successCount = 0;
                let failedCount = 0;
                const errors = [];
    
                // Delete taxes for removed businesses
                for (const businessId of toRemove) {
                    const taxToDelete = editingTaxGroup.taxIds.find(t => t.businessId === businessId);
                    if (taxToDelete) {
                        const res = await fetch(`/api/taxes/${taxToDelete.id}`, {
                            method: 'DELETE',
                            credentials: 'include'
                        });
                        
                        const data = await res.json();
                        
                        if (res.ok) {
                            successCount++;
                        } else {
                            failedCount++;
                            errors.push(`Delete ${getBusinessName(businessId)}: ${data.error}`);
                        }
                    }
                }
    
                // Update taxes for existing businesses
                for (const businessId of toUpdate) {
                    const taxToUpdate = editingTaxGroup.taxIds.find(t => t.businessId === businessId);
                    if (taxToUpdate) {
                        const res = await fetch(`/api/taxes/${taxToUpdate.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify({
                                title: formData.title,
                                value: formData.value,
                                effectiveFrom: formData.effectiveFrom,
                                effectiveTo: formData.effectiveTo || null,
                                country: formData.country,
                                region: formData.region
                            })
                        });
                        
                        const data = await res.json();
                        
                        if (res.ok) {
                            successCount++;
                        } else {
                            failedCount++;
                            errors.push(`Update ${getBusinessName(businessId)}: ${data.error}`);
                        }
                    }
                }
    
                // Create taxes for new businesses
                for (const businessId of toAdd) {
                    const payload = {
                        title: formData.title,
                        value: formData.value,
                        effectiveFrom: formData.effectiveFrom,
                        effectiveTo: formData.effectiveTo || null,
                        country: formData.country,
                        region: formData.region,
                        businessId: businessId
                    };
                    
                    const res = await fetch('/api/taxes', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include',
                        body: JSON.stringify(payload)
                    });
                    
                    const data = await res.json();
                    
                    if (res.ok) {
                        successCount++;
                    } else {
                        failedCount++;
                        errors.push(`Create ${getBusinessName(businessId)}: ${data.error}`);
                    }
                }
    
                await fetchTaxes();
                
                if (failedCount === 0) {
                    setShowModal(false);
                    showSuccess(`Tax updated successfully (${successCount} operations)`);
                } else if (successCount > 0) {
                    showSuccess(`Partial success: ${successCount} succeeded, ${failedCount} failed`);
                    setError(`Some operations failed: ${errors.join('; ')}`);
                } else {
                    setError(`All operations failed: ${errors.join('; ')}`);
                }
            } else {
                let successCount = 0;
                let errorCount = 0;
                const errors = [];
    
                for (const businessId of selectedBusinessIds) {
                    try {
                        const payload = {
                            title: formData.title,
                            value: formData.value,
                            effectiveFrom: formData.effectiveFrom,
                            effectiveTo: formData.effectiveTo || null,
                            country: formData.country,
                            region: formData.region,
                            businessId: businessId
                        };
                        
                        const res = await fetch('/api/taxes', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            credentials: 'include',
                            body: JSON.stringify(payload)
                        });
    
                        const data = await res.json();
    
                        if (res.ok) {
                            successCount++;

                        } else {
                            errorCount++;
                            const errorMsg = `${getBusinessName(businessId)}: ${data.error || 'Unknown error'}`;
                            errors.push(errorMsg);
                            console.error(`Failed to create tax for business ${businessId}:`, errorMsg);
                        }
                    } catch (err) {
                        errorCount++;
                        const errorMsg = `${getBusinessName(businessId)}: ${err.message}`;
                        errors.push(errorMsg);
                        console.error(`Error creating tax for business ${businessId}:`, err);
                    }
                }
    
                await fetchTaxes();
                
                if (errorCount === 0) {
                    setShowModal(false);
                    showSuccess(`Tax created successfully for ${successCount} business(es)`);
                } else if (successCount > 0) {
                    setShowModal(false);
                    showSuccess(`Tax created for ${successCount} business(es), ${errorCount} failed`);
                    console.error('Creation errors:', errors);
                } else {
                    setError(`Failed to create tax: ${errors.join('; ')}`);
                }
            }
        } catch (error) {
            console.error('Save error:', error);
            setError(error.message || 'Failed to save tax');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteClick = () => {
        if (!editingTaxGroup) return;
        setConfirmAction({
            type: 'delete',
            title: 'Delete Tax',
            message: `Are you sure you want to delete ${editingTaxGroup.title} from all ${editingTaxGroup.businessIds.length} business(es)? This action cannot be undone.`,
            confirmText: 'Delete',
            onConfirm: performDelete
        });
        setShowConfirmDialog(true);
    };

    const performDelete = async () => {
        setShowConfirmDialog(false);
        setError('');
        setActionLoading(true);
        
        try {
            let successCount = 0;
            let failedCount = 0;
            const errors = [];
    
            // Delete all taxes in this group
            for (const taxInfo of editingTaxGroup.taxIds) {
                const res = await fetch(`/api/taxes/${taxInfo.id}`, {
                    method: 'DELETE',
                    credentials: 'include'
                });
                
                const data = await res.json();
                
                if (res.ok) {
                    successCount++;
                } else {
                    failedCount++;
                    const businessName = getBusinessName(taxInfo.businessId);
                    errors.push(`${businessName}: ${data.error || 'Unknown error'}`);
                }
            }
    
            await fetchTaxes();
            
            if (failedCount === 0) {
                setShowModal(false);
                showSuccess(`Tax deleted successfully from all ${successCount} business(es)`);
            } else if (successCount > 0) {
                setShowModal(false);
                showSuccess(`Tax deleted from ${successCount} business(es), ${failedCount} failed (in use by products)`);
            } else {
                setError(`Failed to delete tax: ${errors.join('; ')}`);
            }
        } catch (error) {
            setError(error.message || 'Failed to delete tax');
        } finally {
            setActionLoading(false);
        }
    };

    const getBusinessName = (businessId) => {
        const business = businesses.find(b => b.id === businessId);
        return business ? business.name : 'Unknown Business';
    };

    const getBusinessNames = (businessIds) => {
        if (!businesses.length) return 'Loading...';
        // Remove duplicates first
        const uniqueIds = [...new Set(businessIds)];
        const names = uniqueIds.map(id => getBusinessName(id)).filter(name => name !== 'Unknown Business');
        if (names.length === 0) return 'No businesses';
        if (names.length <= 2) return names.join(', ');
        return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto mb-8">
                <button 
                    onClick={() => window.history.back()}
                    className="flex items-center text-gray-700 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back
                </button>

                {error && !showModal && (
                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}
                
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center space-x-8">
                        <h1 className="text-2xl font-semibold">Taxes</h1>
                        <span className="text-gray-600">Total: {taxGroups.length}</span>
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="px-6 py-2 border-2 border-black rounded-full hover:bg-gray-100 transition font-medium"
                    >
                        Create Tax
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Loading...</p>
                    </div>
                ) : taxGroups.length === 0 ? (
                    <div className="text-center py-12 bg-white border-2 border-gray-300">
                        <p className="text-gray-500">No taxes yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {taxGroups.map((taxGroup, idx) => (
                            <div 
                                key={`${taxGroup.title}-${idx}`}
                                onClick={() => handleTaxGroupClick(taxGroup)}
                                className="bg-white border-2 border-black p-6 cursor-pointer hover:bg-gray-50 transition"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-start space-x-4 flex-1">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center">
                                            <img src={taxImage}/>
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-semibold text-lg mb-1">
                                                {taxGroup.title} - {taxGroup.value}%
                                            </h3>
                                            {user.role === 'BUSINESS_ADMIN' && businesses.length > 0 && (
                                                <p className="text-gray-600 text-sm mb-1">
                                                    <Building2 className="w-4 h-4 inline mr-1" />
                                                    {getBusinessNames(taxGroup.businessIds)}
                                                </p>
                                            )}
                                            <p className="text-gray-500 text-sm">
                                                Expires in: {
                                                    taxGroup.effectiveTo !== null 
                                                        ? `${Math.ceil((new Date(taxGroup.effectiveTo) - new Date()) / (1000 * 60 * 60 * 24))} days` 
                                                        : "never"    
                                                }
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-gray-700 font-medium">
                                            {taxGroup.country}
                                        </span>
                                        {taxGroup.region && (
                                            <p className="text-gray-500 text-sm mt-1">
                                                Region: {taxGroup.region}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-500 mt-1">
                                            {taxGroup.businessIds.length} business(es)
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Edit/Create Modal */}
            {showModal && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ backgroundColor: 'rgba(180, 180, 180, 0.9)' }}>
                    <div className="bg-gray-200 p-6 max-w-2xl w-full relative max-h-[90vh] overflow-y-auto">
                        <button 
                            onClick={() => {
                                setShowModal(false);
                                setError('');
                            }}
                            className="mb-4 flex items-center text-gray-700 hover:text-gray-900"
                            disabled={actionLoading}
                        >
                            <ArrowLeft className="w-5 h-5 mr-1" />
                            Back
                        </button>

                        {error && (
                            <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-3 py-2 text-sm">
                                {error}
                            </div>
                        )}

                        <div className="flex justify-center mb-6">
                            <div className="w-24 h-24 flex items-center justify-center">
                                <img src={taxImage}/>
                            </div>
                        </div>

                        <h2 className="text-xl font-semibold text-center mb-6">
                            {editingTaxGroup ? 'Edit Tax' : 'Create Tax'}
                        </h2>

                        {/* Business Selection */}
                        {user.role === 'BUSINESS_ADMIN' && businesses.length > 0 && (
                            <div className="mb-6 bg-white border-2 border-black p-4">
                                <h3 className="font-semibold mb-3 flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    Select Business(es)
                                </h3>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {businesses.map((business) => {
                                        const isChecked = selectedBusinessIds.includes(business.id);
                                        return (
                                            <label 
                                                key={business.id}
                                                className="flex items-center p-3 bg-gray-50 hover:bg-gray-100 cursor-pointer border border-gray-300 transition"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => toggleBusinessSelection(business.id)}
                                                    disabled={actionLoading}
                                                    className="w-5 h-5 mr-3 cursor-pointer"
                                                />
                                                <div className="flex-1">
                                                    <p className="font-medium">{business.name}</p>
                                                    <p className="text-sm text-gray-600">{business.country}</p>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                                <p className="text-sm text-gray-600 mt-2">
                                    {selectedBusinessIds.length} business(es) selected
                                </p>
                            </div>
                        )}

                        <div className="space-y-3 mb-6">
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    placeholder="Title"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <input
                                    type="number"
                                    name="value"
                                    min={1}
                                    step={1}
                                    value={formData.value}
                                    onChange={handleInputChange}
                                    placeholder="Value (%)"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    name="effectiveFrom"
                                    value={formData.effectiveFrom ? formData.effectiveFrom.split("T")[0] : ""}
                                    onChange={handleInputChange}
                                    placeholder="Start date"
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    name="effectiveTo"
                                    value={formData.effectiveTo ? formData.effectiveTo.split("T")[0] : ""}
                                    onChange={handleInputChange}
                                    placeholder="End date (optional)"
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleInputChange}
                                    placeholder="Country"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <input
                                    type="text"
                                    name="region"
                                    value={formData.region}
                                    onChange={handleInputChange}
                                    placeholder="Region (optional)"
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            {editingTaxGroup && (
                                <button 
                                    onClick={handleDeleteClick}
                                    disabled={actionLoading}
                                    className="px-5 py-2 bg-red-500 text-white font-medium hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading ? 'Deleting...' : 'Delete All'}
                                </button>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="ml-auto px-6 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Saving...' : (editingTaxGroup ? 'Update' : 'Create')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Dialog */}
            {showConfirmDialog && confirmAction && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-[60]" style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}>
                    <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
                        <div className="flex items-center mb-4">
                            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mr-4">
                                <AlertCircle className="w-6 h-6 text-orange-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900">
                                {confirmAction.title}
                            </h3>
                        </div>
                        
                        <p className="text-gray-600 mb-6 ml-16">
                            {confirmAction.message}
                        </p>
                        
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowConfirmDialog(false)}
                                className="px-5 py-2 border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition rounded"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmAction.onConfirm}
                                className="px-5 py-2 font-medium text-white transition rounded bg-red-500 hover:bg-red-600"
                            >
                                {confirmAction.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Success Popup */}
            {showSuccessPopup && (
                <div className="fixed top-4 right-4 z-[70] animate-slide-in">
                    <div className="bg-white rounded-lg shadow-lg border-2 border-green-500 p-4 flex items-center gap-3 min-w-[300px]">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                            <CheckCircle className="w-6 h-6 text-green-600" />
                        </div>
                        <p className="text-gray-800 font-medium flex-1">
                            {successMessage}
                        </p>
                        <button
                            onClick={() => setShowSuccessPopup(false)}
                            className="text-gray-400 hover:text-gray-600 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes slide-in {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                .animate-slide-in {
                    animation: slide-in 0.3s ease-out;
                }
            `}</style>
        </div>
    );
}

export default Taxes;