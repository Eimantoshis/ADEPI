import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, AlertCircle, CheckCircle, X, Users, Mail, MapPin, Phone, UserPlus, RefreshCw, Table2, Plus, Trash2 } from 'lucide-react';

function Business({ user, setUser, setSelectedBusiness }) {
    const navigate = useNavigate();
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    
    const [showModal, setShowModal] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showActionMenu, setShowActionMenu] = useState(null);
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [showPlacesModal, setShowPlacesModal] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    
    const [editingBusiness, setEditingBusiness] = useState(null);
    const [transferringBusiness, setTransferringBusiness] = useState(null);
    const [managingPlacesBusiness, setManagingPlacesBusiness] = useState(null);
    const [availableAdmins, setAvailableAdmins] = useState([]);
    const [selectedNewOwner, setSelectedNewOwner] = useState('');
    const [places, setPlaces] = useState([]);
    const [placesLoading, setPlacesLoading] = useState(false);
    const [newPlace, setNewPlace] = useState({ placeName: '', type: 'TABLE' });
    
    const availableBusinessSectors = ["CATERING", "BEAUTY"]

    const [formData, setFormData] = useState({
        businessName: '',
        country: '',
        address: '',
        businessEmail: '',
        phoneNumber: '',
        businessSector: ''
    });

    useEffect(() => {
        fetchBusinesses();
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
            setLoading(true);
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
        } finally {
            setLoading(false);
        }
    };

    const fetchAvailableAdmins = async () => {
        try {
            const res = await fetch('/api/auth/users', {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch users');
            }
            
            const data = await res.json();
            const admins = (data.users || []).filter(u => u.role === 'BUSINESS_ADMIN');
            setAvailableAdmins(admins);
        } catch (error) {
            console.error('Error fetching admins:', error);
            setError('Failed to load available business admins');
        }
    };

    const fetchPlaces = async (businessId) => {
        try {
            setPlacesLoading(true);
            const res = await fetch(`/api/business/${businessId}/places`, {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch places');
            }
            
            const data = await res.json();
            setPlaces(data.places || []);
        } catch (error) {
            console.error('Error fetching places:', error);
            setError('Failed to load places');
        } finally {
            setPlacesLoading(false);
        }
    };

    const showSuccess = (message) => {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    };

    const handleCreateNew = () => {
        setError('');
        setEditingBusiness(null);
        setFormData({
            businessName: '',
            country: '',
            address: '',
            businessEmail: '',
            phoneNumber: '',
            businessSector: ''
        });
        setShowModal(true);
    };

    const handleBusinessClick = (business, e) => {
        if (e.target.closest('.action-button')) {
            return;
        }
        setShowActionMenu(showActionMenu === business.id ? null : business.id);
    };

    const handleEditBusiness = (business) => {
        setError('');
        setEditingBusiness(business);
        setFormData({
            businessName: business.name,
            country: business.country,
            address: business.address,
            businessEmail: business.email,
            phoneNumber: business.phoneNumber,
            businessSector: business.sector
        });
        setShowActionMenu(null);
        setShowModal(true);
    };

    const handleManageEmployees = (business) => {
        setShowActionMenu(null);
        setSelectedBusiness(business);
        navigate('/staff');
    };

    const handleManagePlaces = async (business) => {
        setError('');
        setManagingPlacesBusiness(business);
        setShowActionMenu(null);
        setNewPlace({ placeName: '', type: 'TABLE' });
        await fetchPlaces(business.id);
        setShowPlacesModal(true);
    };

    const handleAddPlace = async () => {
        if (!newPlace.placeName.trim()) {
            setError('Place name is required');
            return;
        }

        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/places/create/${managingPlacesBusiness.id}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    placeName: newPlace.placeName,
                    type: newPlace.type
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to add place');
            }

            await fetchPlaces(managingPlacesBusiness.id);
            setNewPlace({ placeName: '', type: 'TABLE' });
            showSuccess('Place added successfully');
        } catch (error) {
            setError(error.message || 'Failed to add place');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeletePlace = async (placeId) => {
        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/places/delete/${placeId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete place');
            }

            await fetchPlaces(managingPlacesBusiness.id);
            showSuccess('Place deleted successfully');
        } catch (error) {
            setError(error.message || 'Failed to delete place');
        } finally {
            setActionLoading(false);
        }
    };

    const handleTransferClick = async (business) => {
        setError('');
        setTransferringBusiness(business);
        setSelectedNewOwner('');
        setShowActionMenu(null);
        await fetchAvailableAdmins();
        setShowTransferModal(true);
    };

    const handleTransferOwnership = async () => {
        if (!selectedNewOwner || !transferringBusiness) return;
        
        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/business/${transferringBusiness.id}/transfer`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    newOwnerId: selectedNewOwner
                })
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to transfer ownership');
            }

            await fetchBusinesses();
            setShowTransferModal(false);
            setTransferringBusiness(null);
            setSelectedNewOwner('');
            showSuccess('Business ownership transferred successfully');
        } catch (error) {
            setError(error.message || 'Failed to transfer ownership');
        } finally {
            setActionLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        setError('');
        setActionLoading(true);
        
        try {
            if (editingBusiness) {
                const res = await fetch(`/api/business/${editingBusiness.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        name: formData.businessName,
                        country: formData.country,
                        address: formData.address,
                        email: formData.businessEmail,
                        phoneNumber: formData.phoneNumber,
                        sector: formData.businessSector
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to update business');
                }

                await fetchBusinesses();
                setShowModal(false);
                showSuccess('Business updated successfully');
            } else {
                const res = await fetch('/api/business', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify(formData)
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to create business');
                }

                await fetchBusinesses();
                setShowModal(false);
                showSuccess('Business created successfully');
            }
        } catch (error) {
            setError(error.message || 'Failed to save business');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteClick = (business) => {
        setConfirmAction({
            type: 'delete',
            title: 'Delete Business',
            message: `Are you sure you want to delete ${business.name}? This action cannot be undone and will remove all associated data.`,
            confirmText: 'Delete',
            onConfirm: () => performDelete(business.id)
        });
        setShowActionMenu(null);
        setShowConfirmDialog(true);
    };

    const performDelete = async (businessId) => {
        setShowConfirmDialog(false);
        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/business/${businessId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete business');
            }

            await fetchBusinesses();
            showSuccess('Business deleted successfully');
        } catch (error) {
            setError(error.message || 'Failed to delete business');
        } finally {
            setActionLoading(false);
        }
    };

    const getOwnerDisplay = (business) => {
        if (business.owner) {
            return `${business.owner.name} ${business.owner.surname}`;
        }
        return 'Unknown Owner';
    };

    const getEligibleAdmins = () => {
        if (!transferringBusiness) return availableAdmins;
        
        return availableAdmins.filter(admin => {
            const ownerId = typeof transferringBusiness.owner === 'string' 
                ? transferringBusiness.owner 
                : transferringBusiness.owner?.id;
            
            return admin.id !== ownerId;
        });
    };

    const getPlaceTypeLabel = (type) => {
        const labels = {
            TABLE: 'Table',
            SEAT: 'Seat',
            ROOM: 'Room'
        };
        return labels[type] || type;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
            <div className="max-w-6xl mx-auto px-8 py-6">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Dashboard
                </button>

                {error && !showModal && !showTransferModal && !showPlacesModal && (
                    <div className="mb-6 bg-red-500/20 backdrop-blur-md border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">
                            {user.role === 'SUPER_ADMIN' ? 'All Businesses' : 'My Businesses'}
                        </h1>
                        <p className="text-sm text-slate-300">
                            Total: {businesses.length} {businesses.length === 1 ? 'business' : 'businesses'}
                        </p>
                    </div>
                    {user.role === 'BUSINESS_ADMIN' && (
                        <button 
                            onClick={handleCreateNew}
                            className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all"
                        >
                            Create New Business
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-slate-300">Loading businesses...</p>
                    </div>
                ) : businesses.length === 0 ? (
                    <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
                        <Building2 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-300 text-lg">
                            {user.role === 'SUPER_ADMIN' 
                                ? 'No businesses have been created yet.' 
                                : 'No businesses yet. Create your first one!'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {businesses.map((business) => (
                            <div 
                                key={business.id}
                                className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl overflow-hidden transition-all"
                            >
                                <div 
                                    onClick={(e) => handleBusinessClick(business, e)}
                                    className="p-6 cursor-pointer hover:bg-slate-600/20 transition"
                                >
                                    <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                                        <div className="flex items-start space-x-4 flex-1">
                                            <div className="w-14 h-14 rounded-2xl bg-slate-500/30 flex items-center justify-center flex-shrink-0">
                                                <Building2 className="w-7 h-7 text-white opacity-90" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-xl mb-2 text-white">
                                                    {business.name}
                                                </h3>
                                                {user.role === 'SUPER_ADMIN' && (
                                                    <p className="text-sm text-slate-300 mb-3">
                                                        Owner: {getOwnerDisplay(business)}
                                                    </p>
                                                )}
                                                <div className="space-y-2">
                                                    <div className="flex items-center text-slate-300 text-sm">
                                                        <Mail className="w-4 h-4 mr-2 flex-shrink-0" />
                                                        {business.email}
                                                    </div>
                                                    <div className="flex items-center text-slate-300 text-sm">
                                                        <Phone className="w-4 h-4 mr-2 flex-shrink-0" />
                                                        {business.phoneNumber}
                                                    </div>
                                                    <div className="flex items-center text-slate-300 text-sm">
                                                        <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
                                                        {business.address}, {business.country}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center text-white bg-slate-500/30 px-4 py-2 rounded-xl">
                                            <Users className="w-4 h-4 mr-2" />
                                            <span className="text-sm font-medium">{business._count?.users || 0} employees</span>
                                        </div>
                                    </div>
                                </div>

                                {showActionMenu === business.id && (
                                    <div className="border-t border-slate-500/30 bg-slate-700/30 backdrop-blur-md p-5">
                                        <div className="flex gap-3 flex-wrap">
                                            <button
                                                onClick={() => handleManageEmployees(business)}
                                                className="action-button flex-1 min-w-[180px] px-4 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold transition rounded-lg flex items-center justify-center gap-2"
                                            >
                                                <UserPlus className="w-5 h-5" />
                                                Manage Employees
                                            </button>
                                            { business.sector === "CATERING" && (
                                                <button
                                                    onClick={() => handleManagePlaces(business)}
                                                    className="action-button px-4 py-3 bg-gray-800 hover:bg-gray-700 text-white font-semibold transition rounded-lg flex items-center gap-2"
                                                >
                                                    <Table2 className="w-4 h-4" />
                                                    Places
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleEditBusiness(business)}
                                                className="action-button px-4 py-3 bg-slate-500 hover:bg-slate-600 text-white font-semibold transition rounded-lg"
                                            >
                                                Edit
                                            </button>
                                            {user.role === 'SUPER_ADMIN' && (
                                                <button
                                                    onClick={() => handleTransferClick(business)}
                                                    className="action-button px-4 py-3 bg-purple-900 hover:bg-purple-800 text-white font-semibold transition rounded-lg flex items-center gap-2"
                                                >
                                                    <RefreshCw className="w-4 h-4" />
                                                    Transfer
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDeleteClick(business)}
                                                className="action-button px-4 py-3 bg-red-800 hover:bg-red-700 text-white font-semibold transition rounded-lg"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30">
                        <div className="p-6">
                            <h2 className="text-2xl font-bold text-white mb-6">
                                {editingBusiness ? 'Edit Business' : 'Create New Business'}
                            </h2>
                            {error && (
                                <div className="mb-4 bg-red-500/20 border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                                    {error}
                                </div>
                            )}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Business Sector
                                    </label>
                                    <select
                                        name="businessSector"
                                        value={formData.businessSector}
                                        onChange={handleInputChange}
                                        disabled={editingBusiness}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                    >
                                        <option value="" disabled>
                                            Select a business sector
                                        </option>

                                        {availableBusinessSectors.map((sector) => (
                                            <option key={sector} value={sector}>
                                                {sector.charAt(0).toUpperCase() + sector.slice(1).toLowerCase()}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Business Name
                                    </label>
                                    <input
                                        type="text"
                                        name="businessName"
                                        value={formData.businessName}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Country
                                    </label>
                                    <input
                                        type="text"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Address
                                    </label>
                                    <input
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        name="businessEmail"
                                        value={formData.businessEmail}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-200 mb-2">
                                        Phone Number
                                    </label>
                                    <input
                                        type="tel"
                                        name="phoneNumber"
                                        value={formData.phoneNumber}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                                    disabled={actionLoading}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSave}
                                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
                                    disabled={actionLoading}
                                >
                                    {actionLoading ? 'Saving...' : 'Save'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Dialog */}
            {showConfirmDialog && confirmAction && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <h2 className="text-2xl font-bold text-white mb-4">{confirmAction.title}</h2>
                        <p className="text-slate-200 mb-6">{confirmAction.message}</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowConfirmDialog(false)}
                                className="flex-1 px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmAction.onConfirm}
                                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
                            >
                                {confirmAction.confirmText}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Transfer Modal */}
            {showTransferModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <h2 className="text-2xl font-bold text-white mb-4">Transfer Ownership</h2>
                        {error && (
                            <div className="mb-4 bg-red-500/20 border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                                {error}
                            </div>
                        )}
                        <p className="text-slate-200 mb-4">
                            Select new owner for {transferringBusiness?.name}
                        </p>
                        <select
                            value={selectedNewOwner}
                            onChange={(e) => setSelectedNewOwner(e.target.value)}
                            className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white mb-6 focus:outline-none focus:border-slate-400"
                        >
                            <option value="">Select an admin...</option>
                            {getEligibleAdmins().map(admin => (
                                <option key={admin.id} value={admin.id}>
                                    {admin.name} {admin.surname} ({admin.email})
                                </option>
                            ))}
                        </select>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowTransferModal(false)}
                                className="flex-1 px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                                disabled={actionLoading}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleTransferOwnership}
                                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-lg transition"
                                disabled={!selectedNewOwner || actionLoading}
                            >
                                {actionLoading ? 'Transferring...' : 'Transfer'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Places Modal */}
            {showPlacesModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-2xl w-full border border-slate-500/30 p-6 max-h-[80vh] overflow-y-auto">
                        <h2 className="text-2xl font-bold text-white mb-4">
                            Manage Places - {managingPlacesBusiness?.name}
                        </h2>
                        {error && (
                            <div className="mb-4 bg-red-500/20 border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                                {error}
                            </div>
                        )}
                        
                        <div className="mb-6 p-4 bg-slate-700/50 rounded-xl border border-slate-500/30">
                            <h3 className="text-lg font-semibold text-white mb-4">Add New Place</h3>
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    placeholder="Place name"
                                    value={newPlace.placeName}
                                    onChange={(e) => setNewPlace({...newPlace, placeName: e.target.value})}
                                    className="flex-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                />
                                <select
                                    value={newPlace.type}
                                    onChange={(e) => setNewPlace({...newPlace, type: e.target.value})}
                                    className="px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400"
                                >
                                    <option value="TABLE">Table</option>
                                    <option value="SEAT">Seat</option>
                                    <option value="ROOM">Room</option>
                                </select>
                                <button
                                    onClick={handleAddPlace}
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Plus className="w-4 h-4" />
                                    Add
                                </button>
                            </div>
                        </div>

                        {placesLoading ? (
                            <div className="text-center py-8">
                                <p className="text-slate-300">Loading places...</p>
                            </div>
                        ) : places.length === 0 ? (
                            <div className="text-center py-8 text-slate-300">
                                No places added yet
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {places.map(place => (
                                    <div key={place.id} className="flex items-center justify-between p-4 bg-slate-700/50 rounded-lg border border-slate-500/30">
                                        <div className="flex items-center gap-3">
                                            <Table2 className="w-5 h-5 text-slate-300" />
                                            <div>
                                                <p className="text-white font-medium">{place.name}</p>
                                                <p className="text-sm text-slate-400">{getPlaceTypeLabel(place.type)}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeletePlace(place.id)}
                                            disabled={actionLoading}
                                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition disabled:opacity-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <button
                            onClick={() => setShowPlacesModal(false)}
                            className="w-full mt-6 px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500"
                        >
                            Close
                        </button>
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

export default Business;