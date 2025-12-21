import { useState, useEffect } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle, X, Building2, Percent } from 'lucide-react';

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
            
            const grouped = {};
            taxes.forEach(tax => {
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
                    grouped[key].taxIds.push({ id: tax.id, businessId: tax.businessId });
                    grouped[key].businessIds.push(tax.businessId);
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
                        }
                    } catch (err) {
                        errorCount++;
                        const errorMsg = `${getBusinessName(businessId)}: ${err.message}`;
                        errors.push(errorMsg);
                    }
                }
    
                await fetchTaxes();
                
                if (errorCount === 0) {
                    setShowModal(false);
                    showSuccess(`Tax created successfully for ${successCount} business(es)`);
                } else if (successCount > 0) {
                    setShowModal(false);
                    showSuccess(`Tax created for ${successCount} business(es), ${errorCount} failed`);
                } else {
                    setError(`Failed to create tax: ${errors.join('; ')}`);
                }
            }
        } catch (error) {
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
                showSuccess(`Tax deleted from ${successCount} business(es), ${failedCount} failed`);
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
        const uniqueIds = [...new Set(businessIds)];
        const names = uniqueIds.map(id => getBusinessName(id)).filter(name => name !== 'Unknown Business');
        if (names.length === 0) return 'No businesses';
        if (names.length <= 2) return names.join(', ');
        return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
            <div className="max-w-6xl mx-auto px-8 py-6">
                <button 
                    onClick={() => window.history.back()}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Dashboard
                </button>

                {error && !showModal && (
                    <div className="mb-6 bg-red-500/20 backdrop-blur-md border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">Taxes</h1>
                        <p className="text-sm text-slate-300">
                            Total: {taxGroups.length} {taxGroups.length === 1 ? 'tax' : 'taxes'}
                        </p>
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all"
                    >
                        Create Tax
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-slate-300">Loading taxes...</p>
                    </div>
                ) : taxGroups.length === 0 ? (
                    <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
                        <Percent className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-300 text-lg">No taxes yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {taxGroups.map((taxGroup, idx) => (
                            <div 
                                key={`tax-${idx}`}
                                onClick={() => handleTaxGroupClick(taxGroup)}
                                className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 cursor-pointer hover:bg-slate-600/20 transition"
                            >
                                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                                    <div className="flex items-start space-x-4 flex-1">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-500/30 flex items-center justify-center flex-shrink-0">
                                            <Percent className="w-7 h-7 text-white opacity-90" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-semibold text-xl mb-1 text-white">
                                                {taxGroup.title} - {taxGroup.value}%
                                            </h3>
                                            {user.role === 'BUSINESS_ADMIN' && businesses.length > 0 && (
                                                <p className="text-slate-300 text-sm mb-1 flex items-center">
                                                    <Building2 className="w-4 h-4 inline mr-1" />
                                                    {getBusinessNames(taxGroup.businessIds)}
                                                </p>
                                            )}
                                            <p className="text-slate-400 text-sm">
                                                Expires in: {
                                                    taxGroup.effectiveTo !== null 
                                                        ? `${Math.ceil((new Date(taxGroup.effectiveTo) - new Date()) / (1000 * 60 * 60 * 24))} days` 
                                                        : "never"    
                                                }
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right md:ml-4 flex-shrink-0">
                                        <span className="text-white font-semibold">
                                            {taxGroup.country}
                                        </span>
                                        {taxGroup.region && (
                                            <p className="text-slate-300 text-sm mt-1">
                                                Region: {taxGroup.region}
                                            </p>
                                        )}
                                        <p className="text-xs text-slate-400 mt-1">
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
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-2xl w-full border border-slate-500/30 p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-16 h-16 rounded-full bg-slate-500/30 flex items-center justify-center flex-shrink-0">
                                <Percent className="w-8 h-8 text-white opacity-90" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">
                                {editingTaxGroup ? 'Edit Tax' : 'Create Tax'}
                            </h2>
                        </div>

                        {error && (
                            <div className="mb-4 bg-red-500/20 border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                                {error}
                            </div>
                        )}

                        {/* Business Selection */}
                        {user.role === 'BUSINESS_ADMIN' && businesses.length > 0 && (
                            <div className="mb-6 bg-slate-700/50 border border-slate-500/30 rounded-xl p-4">
                                <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    Select Business(es)
                                </h3>
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 
                                    [&::-webkit-scrollbar]:w-2 
                                    [&::-webkit-scrollbar-track]:bg-slate-700/30 
                                    [&::-webkit-scrollbar-thumb]:bg-slate-500/50 
                                    [&::-webkit-scrollbar-thumb]:rounded-full 
                                    [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70
                                    scrollbar-thin scrollbar-track-slate-700/30 scrollbar-thumb-slate-500/50">
                                    {businesses.map((business) => {
                                        const isChecked = selectedBusinessIds.includes(business.id);
                                        return (
                                            <div
                                                key={business.id}
                                                onClick={() => !actionLoading && toggleBusinessSelection(business.id)}
                                                className={`group flex items-center p-3 rounded-lg border cursor-pointer transition-all
                                                    ${actionLoading ? 'cursor-not-allowed opacity-50' : 'hover:bg-slate-600/30'}
                                                    ${isChecked
                                                    ? 'bg-slate-600/30 border-indigo-300/40'
                                                    : 'bg-slate-700/50 border-slate-500/30'
                                                    }
                                                `}
                                                >
                                                <div
                                                    className={`relative w-5 h-5 mr-3 flex items-center justify-center rounded-md border transition-all
                                                    ${isChecked
                                                        ? 'bg-indigo-400 border-indigo-300'
                                                        : 'bg-transparent border-slate-400/40 group-hover:border-slate-300/70'
                                                    }
                                                    `}
                                                >
                                                    {isChecked && (
                                                    <svg
                                                        className="w-3.5 h-3.5 text-white"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3"
                                                    >
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                    )}
                                                </div>

                                                <div className="flex-1">
                                                    <p className="font-medium text-white">{business.name}</p>
                                                    <p className="text-sm text-slate-400">{business.country}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                <p className="text-sm text-slate-300 mt-2">
                                    {selectedBusinessIds.length} business(es) selected
                                </p>
                            </div>
                        )}

                    <div className="space-y-4 mb-6">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    Title
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (value === '' || /^\d+$/.test(value)) {
                                        setFormData({ ...formData, title: value });
                                        }
                                    }}
                                    onKeyDown={(e) => {
                                        if (!/\d|Backspace|Delete|Tab|ArrowLeft|ArrowRight|ArrowUp|ArrowDown/.test(e.key)) {
                                        e.preventDefault();
                                        }
                                    }}
                                    placeholder="Enter tax title"
                                    required
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                    />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    Value (%)
                                </label>
                                <input
                                    type="number"
                                    name="value"
                                    min={1}
                                    step={1}
                                    value={formData.value}
                                    onChange={handleInputChange}
                                    placeholder="Enter percentage"
                                    required
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-moz-appearance]:textfield"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    Start Date
                                </label>
                                <input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    name="effectiveFrom"
                                    value={formData.effectiveFrom ? formData.effectiveFrom.split("T")[0] : ""}
                                    onChange={handleInputChange}
                                    placeholder="Select start date"
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    End Date (Optional)
                                </label>
                                <input
                                    type="date"
                                    min={new Date().toISOString().split("T")[0]}
                                    name="effectiveTo"
                                    value={formData.effectiveTo ? formData.effectiveTo.split("T")[0] : ""}
                                    onChange={handleInputChange}
                                    placeholder="Select end date"
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    Country
                                </label>
                                <input
                                    type="text"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleInputChange}
                                    placeholder="Enter country"
                                    required
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">
                                    Region (Optional)
                                </label>
                                <input
                                    type="text"
                                    name="region"
                                    value={formData.region}
                                    onChange={handleInputChange}
                                    placeholder="Enter region"
                                    disabled={actionLoading}
                                    className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                            </div>
                        </div>
                    </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => {
                                    setShowModal(false);
                                    setError('');
                                }}
                                disabled={actionLoading}
                                className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            {editingTaxGroup && (
                                <button 
                                    onClick={handleDeleteClick}
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                                >
                                    Delete All
                                </button>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="ml-auto px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                            >
                                {actionLoading ? 'Saving...' : (editingTaxGroup ? 'Update' : 'Create')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirmation Dialog */}
            {showConfirmDialog && confirmAction && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <div className="flex items-center mb-4">
                            <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center mr-4 border border-orange-400/30">
                                <AlertCircle className="w-6 h-6 text-orange-300" />
                            </div>
                            <h3 className="text-xl font-semibold text-white">
                                {confirmAction.title}
                            </h3>
                        </div>
                        
                        <p className="text-slate-200 mb-6 ml-16">
                            {confirmAction.message}
                        </p>
                        
                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setShowConfirmDialog(false)}
                                className="px-5 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmAction.onConfirm}
                                className="px-5 py-2 font-semibold text-white transition rounded-lg bg-red-600 hover:bg-red-700"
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
                    <div className="bg-slate-700/95 backdrop-blur-md rounded-xl shadow-lg border border-green-500/40 p-4 flex items-center gap-3 min-w-[300px]">
                        <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0 border border-green-400/30">
                            <CheckCircle className="w-6 h-6 text-green-300" />
                        </div>
                        <p className="text-white font-medium flex-1">
                            {successMessage}
                        </p>
                        <button
                            onClick={() => setShowSuccessPopup(false)}
                            className="text-slate-400 hover:text-slate-200 transition"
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