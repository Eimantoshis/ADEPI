import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowLeft, AlertCircle, CheckCircle, X, Users, Mail, MapPin, Phone, UserPlus, RefreshCw, Table2, Plus, Trash2 } from 'lucide-react';
import { BackButton } from '../components/BackButton';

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
    
    const [formData, setFormData] = useState({
        businessName: '',
        country: '',
        address: '',
        businessEmail: '',
        phoneNumber: ''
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
            phoneNumber: ''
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
            phoneNumber: business.phoneNumber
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
                        phoneNumber: formData.phoneNumber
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

    const getEmptyStateMessage = () => {
        if (user.role === 'SUPER_ADMIN') {
            return 'No businesses have been created yet.';
        } else if (user.role === 'BUSINESS_ADMIN') {
            return 'No businesses yet. Create your first one!';
        }
        return 'No businesses available.';
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto mb-8">
                <BackButton
                    onClick={() => navigate('/')}
                    className="flex items-center text-gray-700 hover:text-gray-900 mb-6"
                >
                    Back
                </BackButton>

                {error && !showModal && !showTransferModal && !showPlacesModal && (
                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}
                
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center space-x-8">
                        <h1 className="text-2xl font-semibold">
                            {user.role === 'SUPER_ADMIN' ? 'All Businesses' : 'My Businesses'}
                        </h1>
                        <span className="text-gray-600">Total: {businesses.length}</span>
                    </div>
                    {user.role === 'BUSINESS_ADMIN' && (
                        <button 
                            onClick={handleCreateNew}
                            className="px-6 py-2 border-2 border-black rounded-full hover:bg-gray-100 transition font-medium"
                        >
                            Create New Business
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Loading...</p>
                    </div>
                ) : businesses.length === 0 ? (
                    <div className="text-center py-12 bg-white border-2 border-gray-300">
                        <p className="text-gray-500">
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
                                className="bg-white border-2 border-black relative"
                            >
                                <div 
                                    onClick={(e) => handleBusinessClick(business, e)}
                                    className="p-6 cursor-pointer hover:bg-gray-50 transition"
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-start space-x-4 flex-1">
                                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                <Building2 className="w-7 h-7 text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="font-semibold text-lg mb-2">
                                                    {business.name}
                                                </h3>
                                                {user.role === 'SUPER_ADMIN' && (
                                                    <p className="text-sm text-gray-600 mb-2">
                                                        Owner: {getOwnerDisplay(business)}
                                                    </p>
                                                )}
                                                <div className="space-y-1">
                                                    <div className="flex items-center text-gray-600 text-sm">
                                                        <Mail className="w-4 h-4 mr-2" />
                                                        {business.email}
                                                    </div>
                                                    <div className="flex items-center text-gray-600 text-sm">
                                                        <Phone className="w-4 h-4 mr-2" />
                                                        {business.phoneNumber}
                                                    </div>
                                                    <div className="flex items-center text-gray-600 text-sm">
                                                        <MapPin className="w-4 h-4 mr-2" />
                                                        {business.address}, {business.country}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center text-gray-600 bg-gray-100 px-3 py-2 rounded">
                                            <Users className="w-4 h-4 mr-2" />
                                            <span className="text-sm font-medium">{business._count?.users || 0} employees</span>
                                        </div>
                                    </div>
                                </div>

                                {showActionMenu === business.id && (
                                    <div className="border-t-2 border-black bg-gray-50 p-4">
                                        <div className="flex gap-3 flex-wrap">
                                            <button
                                                onClick={() => handleManageEmployees(business)}
                                                className="action-button flex-1 min-w-[180px] px-4 py-3 bg-blue-500 text-white font-medium hover:bg-blue-600 transition rounded flex items-center justify-center gap-2"
                                            >
                                                <UserPlus className="w-5 h-5" />
                                                Manage Employees
                                            </button>
                                            <button
                                                onClick={() => handleManagePlaces(business)}
                                                className="action-button px-4 py-3 bg-indigo-500 text-white font-medium hover:bg-indigo-600 transition rounded flex items-center gap-2"
                                            >
                                                <Table2 className="w-4 h-4" />
                                                Places
                                            </button>
                                            <button
                                                onClick={() => handleEditBusiness(business)}
                                                className="action-button px-4 py-3 bg-gray-600 text-white font-medium hover:bg-gray-700 transition rounded"
                                            >
                                                Edit
                                            </button>
                                            {user.role === 'SUPER_ADMIN' && (
                                                <button
                                                    onClick={() => handleTransferClick(business)}
                                                    className="action-button px-4 py-3 bg-purple-500 text-white font-medium hover:bg-purple-600 transition rounded flex items-center gap-2"
                                                >
                                                    <RefreshCw className="w-4 h-4" />
                                                    Transfer
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDeleteClick(business)}
                                                className="action-button px-4 py-3 bg-red-500 text-white font-medium hover:bg-red-600 transition rounded"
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
                            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
                                <Building2 className="w-12 h-12 text-gray-400" />
                            </div>
                        </div>

                        <div className="space-y-3 mb-6">
                            <input
                                type="text"
                                name="businessName"
                                value={formData.businessName}
                                onChange={handleInputChange}
                                placeholder="Business Name"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            />
                            <input
                                type="email"
                                name="businessEmail"
                                value={formData.businessEmail}
                                onChange={handleInputChange}
                                placeholder="Business Email"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            />
                            <input
                                type="tel"
                                name="phoneNumber"
                                value={formData.phoneNumber}
                                onChange={handleInputChange}
                                placeholder="Phone Number"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            />
                            <input
                                type="text"
                                name="address"
                                value={formData.address}
                                onChange={handleInputChange}
                                placeholder="Address"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            />
                            <input
                                type="text"
                                name="country"
                                value={formData.country}
                                onChange={handleInputChange}
                                placeholder="Country"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="ml-auto px-6 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Saving...' : (editingBusiness ? 'Update' : 'Create')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Places Management Modal */}
            {showPlacesModal && managingPlacesBusiness && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ backgroundColor: 'rgba(180, 180, 180, 0.9)' }}>
                    <div className="bg-gray-200 p-6 max-w-2xl w-full relative max-h-[90vh] overflow-y-auto">
                        <button 
                            onClick={() => {
                                setShowPlacesModal(false);
                                setError('');
                                setManagingPlacesBusiness(null);
                                setPlaces([]);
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
                            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
                                <Table2 className="w-12 h-12 text-indigo-500" />
                            </div>
                        </div>

                        <h2 className="text-xl font-semibold text-center mb-2">Manage Places</h2>
                        <p className="text-center text-gray-600 mb-6">
                            <strong>{managingPlacesBusiness.name}</strong>
                        </p>

                        {/* Add New Place */}
                        <div className="bg-white border-2 border-black p-4 mb-6">
                            <h3 className="font-semibold mb-3">Add New Place</h3>
                            <div className="flex gap-3">
                                <input
                                    type="text"
                                    value={newPlace.placeName}
                                    onChange={(e) => setNewPlace({ ...newPlace, placeName: e.target.value })}
                                    placeholder="Place Name (e.g., Table 1)"
                                    disabled={actionLoading}
                                    className="flex-1 px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <select
                                    value={newPlace.type}
                                    onChange={(e) => setNewPlace({ ...newPlace, type: e.target.value })}
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                >
                                    <option value="TABLE">Table</option>
                                    <option value="SEAT">Seat</option>
                                    <option value="ROOM">Room</option>
                                </select>
                                <button
                                    onClick={handleAddPlace}
                                    disabled={actionLoading || !newPlace.placeName.trim()}
                                    className="px-4 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    <Plus className="w-4 h-4" />
                                    Add
                                </button>
                            </div>
                        </div>

                        {/* Places List */}
                        <div className="bg-white border-2 border-black p-4">
                            <h3 className="font-semibold mb-3">Existing Places ({places.length})</h3>
                            
                            {placesLoading ? (
                                <div className="text-center py-6 text-gray-500">Loading places...</div>
                            ) : places.length === 0 ? (
                                <div className="text-center py-6 text-gray-500">No places yet. Add your first one above!</div>
                            ) : (
                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                    {places.map((place) => (
                                        <div 
                                            key={place.id}
                                            className="flex items-center justify-between p-3 bg-gray-50 border border-gray-300 hover:bg-gray-100 transition"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                                                    <Table2 className="w-5 h-5 text-indigo-600" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{place.placeName}</p>
                                                    <p className="text-sm text-gray-600">{getPlaceTypeLabel(place.type)}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleDeletePlace(place.id)}
                                                disabled={actionLoading}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded transition disabled:opacity-50"
                                                title="Delete place"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Transfer Ownership Modal */}
            {showTransferModal && transferringBusiness && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ backgroundColor: 'rgba(180, 180, 180, 0.9)' }}>
                    <div className="bg-gray-200 p-6 max-w-md w-full relative">
                        <button 
                            onClick={() => {
                                setShowTransferModal(false);
                                setError('');
                                setTransferringBusiness(null);
                                setSelectedNewOwner('');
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
                            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
                                <RefreshCw className="w-12 h-12 text-purple-500" />
                            </div>
                        </div>

                        <h2 className="text-xl font-semibold text-center mb-2">Transfer Ownership</h2>
                        <p className="text-center text-gray-600 mb-6">
                            Transfer <strong>{transferringBusiness.name}</strong> to a new owner
                        </p>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Select New Owner (Business Admin)
                            </label>
                            <select
                                value={selectedNewOwner}
                                onChange={(e) => setSelectedNewOwner(e.target.value)}
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                            >
                                <option value="">Select a Business Admin...</option>
                                {getEligibleAdmins().map((admin) => (
                                    <option key={admin.id} value={admin.id}>
                                        {admin.name} {admin.surname} ({admin.email})
                                    </option>
                                ))}
                            </select>
                            {getEligibleAdmins().length === 0 && (
                                <p className="mt-2 text-sm text-red-600">
                                    No other business admins available for transfer.
                                </p>
                            )}
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={handleTransferOwnership}
                                disabled={actionLoading || !selectedNewOwner}
                                className="w-full px-6 py-2 bg-purple-500 text-white font-medium hover:bg-purple-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Transferring...' : 'Transfer Ownership'}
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

export default Business;