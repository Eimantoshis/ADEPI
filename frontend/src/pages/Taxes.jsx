import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ArrowLeft, AlertCircle, CheckCircle, X } from 'lucide-react';
import { BackButton } from '../components/BackButton';

import taxImage from '../images/tax.png';

function Taxes({ user }) {
    const navigate = useNavigate();
    const [taxes, setTaxes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    
    const [showModal, setShowModal] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    
    const [editingTax, setEditingTax] = useState(null);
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
    }, []);

    // Auto-hide success popup after 3 seconds
    useEffect(() => {
        if (showSuccessPopup) {
            const timer = setTimeout(() => {
                setShowSuccessPopup(false);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [showSuccessPopup]);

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
            const retrievedTaxes = data.taxes;
            retrievedTaxes.sort((a, b) => a.title.localeCompare(b.title));
            setTaxes(retrievedTaxes || []);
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
        setEditingTax(null);
        setFormData({
            title: '',
            value: '',
            effectiveFrom: '',
            effectiveTo: '',
            country: '',
            region: ''
        });
        setShowModal(true);
    };

    const handleTaxClick = (tax) => {
        setError('');
        setEditingTax(tax);
        setFormData({
            title: tax.title,
            value: tax.value,
            effectiveFrom: tax.effectiveFrom,
            effectiveTo: tax.effectiveTo,
            country: tax.country,
            region: tax.region
        });
        setShowModal(true);
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        setError('');
        setActionLoading(true);
        
        try {
            if (editingTax) {
                // Update existing user
                const res = await fetch(`/api/taxes/${editingTax.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        title: formData.title,
                        value: formData.value,
                        effectiveFrom: formData.effectiveFrom,
                        effectiveTo: formData.effectiveTo ? formData.effectiveTo : null,
                        country: formData.country,
                        region: formData.region
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to update tax');
                }

                await fetchTaxes();
                setShowModal(false);
                showSuccess('Tax updated successfully');
            } else {
                // Create new user
                const res = await fetch('/api/taxes', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        title: formData.title,
                        value: formData.value,
                        effectiveFrom: formData.effectiveFrom,
                        effectiveTo: formData.effectiveTo ? formData.effectiveTo : null,
                        country: formData.country,
                        region: formData.region,
                        businessId: user.businessId
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to create tax');
                }

                await fetchTaxes();
                setShowModal(false);
                showSuccess('Tax created successfully');
            }
        } catch (error) {
            setError(error.message || 'Failed to save tax');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteClick = () => {
        if (!editingTax) return;
        setConfirmAction({
            type: 'delete',
            title: 'Delete Tax',
            message: `Are you sure you want to delete ${editingTax.title}? This action cannot be undone.`,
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
            const res = await fetch(`/api/taxes/${editingTax.id}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete tax');
            }

            await fetchTaxes();
            setShowModal(false);
            showSuccess('Tax deleted successfully');
        } catch (error) {
            setError(error.message || 'Failed to delete tax');
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            {/* Header */}
            <div className="max-w-4xl mx-auto mb-8">
                <BackButton
                    onClick={() => navigate('/')}
                    className="flex items-center text-gray-700 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back
                </BackButton>

                {error && !showModal && (
                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}
                
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center space-x-8">
                        <h1 className="text-2xl font-semibold">Taxes</h1>
                        <span className="ml-80 text-gray-600">Total: {taxes.length}</span>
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
                ) : taxes.length === 0 ? (
                    <div className="text-center py-12 bg-white border-2 border-gray-300">
                        <p className="text-gray-500">No taxes yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {taxes.map((tax) => (
                            <div 
                                key={tax.id}
                                onClick={() => handleTaxClick(tax)}
                                className="bg-white border-2 border-black p-6 cursor-pointer hover:bg-gray-50 transition"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-start space-x-4">
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center">
                                            <img 
                                                src={taxImage} 
                                                alt="Tax image" 
                                                className="w-12 h-12 object-cover"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-lg mb-1">
                                                {tax.title} <br /> {tax.value}%
                                            </h3>
                                            <p className="text-gray-500 text-sm">Expires in: {
                                                    tax.effectiveTo !== null ? `${Math.ceil((new Date(tax.effectiveTo) - new Date()) / (1000 * 60 * 60 * 24))} days` : "never"    
                                                }
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-gray-700 font-medium">
                                            {tax.country}
                                        </span>
                                        {tax.region && (
                                            <p className="text-gray-500 text-sm mt-1">
                                                Region: {tax.region}
                                            </p>
                                        )}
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
                    <div className="bg-gray-200 p-6 max-w-md w-full relative">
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
                                <img 
                                    src={taxImage} 
                                    alt="Tax image" 
                                    className="w-20 h-20 object-cover"
                                />
                            </div>
                        </div>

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
                                    placeholder="Value"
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
                                    placeholder="Region"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3">
                            {editingTax && (
                                <button 
                                    onClick={handleDeleteClick}
                                    disabled={actionLoading}
                                    className="px-5 py-2 bg-red-500 text-white font-medium hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading ? 'Deleting...' : 'Delete'}
                                </button>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="ml-auto px-6 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Saving...' : (editingTax ? 'Update' : 'Create')}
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
                                className={`px-5 py-2 font-medium text-white transition rounded ${
                                    confirmAction.type === 'delete' 
                                        ? 'bg-red-500 hover:bg-red-600' 
                                        : 'bg-orange-500 hover:bg-orange-600'
                                }`}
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