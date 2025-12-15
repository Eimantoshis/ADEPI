import { useState, useEffect } from 'react';
import { User, ArrowLeft, AlertCircle, CheckCircle, X, Building2 } from 'lucide-react';
import { BackButton } from '../components/BackButton';
import { useNavigate } from 'react-router-dom';

function Staff({ user, selectedBusiness, setSelectedBusiness }) {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    
    const [showModal, setShowModal] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');

    const [monthlyTips, setMonthlyTips] = useState({});
    
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        surname: '',
        email: '',
        salary: '',
        role: ''
    });

    const navigate = useNavigate();

    useEffect(() => {
        void fetchEmployees();
        void fetchMonthlyTips();
    }, [selectedBusiness]);

    useEffect(() => {
        if (showSuccessPopup) {
            const timer = setTimeout(() => {
                setShowSuccessPopup(false);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [showSuccessPopup]);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const url = selectedBusiness 
                ? `/api/business/${selectedBusiness.id}/users`
                : '/api/auth/users';
            
            const res = await fetch(url, {
                credentials: 'include'
            });
            
            if (!res.ok) {
                throw new Error('Failed to fetch employees');
            }
            
            const data = await res.json();
            setEmployees(data.users || []);
        } catch (error) {
            console.error('Error fetching employees:', error);
            setError('Failed to load employees');
        } finally {
            setLoading(false);
        }
    };

    const fetchMonthlyTips = async () => {
        if (!selectedBusiness) return;

        try {
            const res = await fetch(
                `/api/business/${selectedBusiness.id}/staff-monthly-tips`,
                { credentials: 'include' }
            );

            if (!res.ok) {
                throw new Error('Failed to fetch monthly tips');
            }

            const data = await res.json();
            
            const tipsMap = {};
            for (const staff of data.staff) {
                tipsMap[staff.id] = staff.monthlyTips;
            }

            setMonthlyTips(tipsMap);
        } catch (error) {
            console.error('Error fetching monthly tips:', error);
        }
    };

    const showSuccess = (message) => {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    };

    const handleCreateNew = () => {
        setError('');
        setEditingEmployee(null);
        const defaultRole = selectedBusiness ? 'WORKER' : (user.role === 'SUPER_ADMIN' ? 'BUSINESS_ADMIN' : 'WORKER');
        setFormData({
            name: '',
            surname: '',
            email: '',
            salary: '',
            role: defaultRole
        });
        setShowModal(true);
    };

    const handleEmployeeClick = (employee) => {
        setError('');
        setEditingEmployee(employee);
        setFormData({
            name: employee.name,
            surname: employee.surname,
            email: employee.email,
            salary: employee.salary ? employee.salary.toString() : '',
            role: employee.role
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
            if (editingEmployee) {
                const res = await fetch(`/api/auth/users/${editingEmployee.id}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        name: formData.name,
                        surname: formData.surname,
                        email: formData.email,
                        salary: formData.salary ? parseFloat(formData.salary) : null,
                        role: formData.role
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to update user');
                }

                await fetchEmployees();
                await fetchMonthlyTips();
                setShowModal(false);
                showSuccess('User updated successfully');
            } else {
                const res = await fetch('/api/auth/users', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        email: formData.email,
                        name: formData.name,
                        surname: formData.surname,
                        salary: formData.salary ? parseFloat(formData.salary) : null,
                        role: formData.role,
                        businessId: selectedBusiness?.id || null
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to create user');
                }

                await fetchEmployees();
                await fetchMonthlyTips();
                setShowModal(false);
                showSuccess('User created successfully');
            }
        } catch (error) {
            setError(error.message || 'Failed to save user');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteClick = () => {
        if (!editingEmployee) return;
        setConfirmAction({
            type: 'delete',
            title: 'Delete User',
            message: `Are you sure you want to delete ${editingEmployee.name} ${editingEmployee.surname}? This action cannot be undone.`,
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
            const res = await fetch(`/api/auth/users/${editingEmployee.id}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to delete user');
            }

            await fetchEmployees();
            await fetchMonthlyTips();
            setShowModal(false);
            showSuccess('User deleted successfully');
        } catch (error) {
            setError(error.message || 'Failed to delete user');
        } finally {
            setActionLoading(false);
        }
    };

    const handleResetPasswordClick = () => {
        if (!editingEmployee) return;
        setConfirmAction({
            type: 'reset',
            title: 'Reset Password',
            message: `Are you sure you want to reset the password for ${editingEmployee.name} ${editingEmployee.surname}? They will need to set a new password on their next login.`,
            confirmText: 'Reset Password',
            onConfirm: performResetPassword
        });
        setShowConfirmDialog(true);
    };

    const performResetPassword = async () => {
        setShowConfirmDialog(false);
        setError('');
        setActionLoading(true);
        
        try {
            const res = await fetch(`/api/auth/users/${editingEmployee.id}/reset-password`, {
                method: 'POST',
                credentials: 'include'
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to reset password');
            }

            await fetchEmployees();
            await fetchMonthlyTips();
            setShowModal(false);
            showSuccess(data.message || 'Password reset successfully');
        } catch (error) {
            setError(error.message || 'Failed to reset password');
        } finally {
            setActionLoading(false);
        }
    };

    const getRoleLabel = (role) => {
        const labels = {
            'SUPER_ADMIN': 'Super Admin',
            'BUSINESS_ADMIN': 'Business Admin',
            'MANAGER': 'Manager',
            'WORKER': 'Worker'
        };
        return labels[role] || role;
    };

    const getAvailableRoles = () => {
        if (selectedBusiness) {
            // When managing a specific business, only offer Manager and Worker
            return ['MANAGER', 'WORKER'];
        } else if (user.role === 'SUPER_ADMIN') {
            return ['BUSINESS_ADMIN', 'MANAGER', 'WORKER'];
        } else if (user.role === 'BUSINESS_ADMIN') {
            return ['MANAGER', 'WORKER'];
        }
        return [];
    };

    const getPageTitle = () => {
        if (selectedBusiness) {
            return `${selectedBusiness.name} - Employees`;
        }
        return user.role === 'SUPER_ADMIN' ? 'Business Owners' : 'Employees';
    };

    const getButtonText = () => {
        if (selectedBusiness) {
            return 'Add Employee';
        }
        return user.role === 'SUPER_ADMIN' ? 'Create New Owner' : 'Create New Employee';
    };
    const handleBack = () => {
        if (selectedBusiness && setSelectedBusiness) {
            setSelectedBusiness(null);
            navigate('/business');
        } else {
            navigate('/');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <div className="max-w-4xl mx-auto mb-8">
                <BackButton
                    onClick={handleBack}
                    className="flex items-center text-gray-700 hover:text-gray-900 mb-6"
                >
                    Back
                </BackButton>

                {error && !showModal && (
                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}
                
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center space-x-8">
                        <h1 className="text-2xl font-semibold">{getPageTitle()}</h1>
                        <span className="text-gray-600">Total: {employees.length}</span>
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="px-6 py-2 border-2 border-black rounded-full hover:bg-gray-100 transition font-medium"
                    >
                        {getButtonText()}
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500">Loading...</p>
                    </div>
                ) : employees.length === 0 ? (
                    <div className="text-center py-12 bg-white border-2 border-gray-300">
                        <p className="text-gray-500">No employees yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {employees.map((employee) => (
                            <div 
                                key={employee.id}
                                onClick={() => handleEmployeeClick(employee)}
                                className="bg-white border-2 border-black p-6 cursor-pointer hover:bg-gray-50 transition"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-start space-x-4 flex-1">
                                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                                            <User className="w-6 h-6 text-gray-600" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-semibold text-lg mb-1">
                                                {employee.name} {employee.surname}
                                            </h3>
                                            <p className="text-gray-500 text-sm mb-2">{employee.email}</p>
                                            
                                            {/* Business Admin - Show owned businesses */}
                                            {employee.role === 'BUSINESS_ADMIN' && employee.ownedBusinesses && employee.ownedBusinesses.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    {employee.ownedBusinesses.map((business) => (
                                                        <div 
                                                            key={business.id}
                                                            className="inline-flex items-center bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium"
                                                        >
                                                            <Building2 className="w-3 h-3 mr-1" />
                                                            {business.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            
                                            {/* Manager/Worker - Show employer business */}
                                            {(employee.role === 'MANAGER' || employee.role === 'WORKER') && employee.employerBusiness && (
                                                <div className="inline-flex items-center bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-medium mt-2">
                                                    <Building2 className="w-3 h-3 mr-1" />
                                                    {employee.employerBusiness.name}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right ml-4 flex-shrink-0">
                                        <span className="text-gray-700 font-medium">
                                            {getRoleLabel(employee.role)}
                                        </span>
                                        {employee.salary && (
                                            <p className="text-gray-500 text-sm mt-1">
                                                ${parseFloat(employee.salary).toLocaleString()}
                                            </p>
                                        )}
                                        {selectedBusiness && employee.role === 'WORKER' && (
                                            <p className="text-green-600 text-sm mt-1 font-medium">
                                                Tips this month: €
                                                {(monthlyTips[employee.id] ?? 0).toFixed(2)}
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
                            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center">
                                <User className="w-12 h-12 text-gray-400" />
                            </div>
                        </div>

                        <div className="space-y-3 mb-6">
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="Name"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <input
                                    type="text"
                                    name="surname"
                                    value={formData.surname}
                                    onChange={handleInputChange}
                                    placeholder="Surname"
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="salary"
                                    value={formData.salary}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (value === '' || (/^\d+$/.test(value) && parseInt(value) > 0)) {
                                            setFormData({ ...formData, salary: value });
                                        }
                                    }}
                                    placeholder="Salary (optional)"
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600 disabled:bg-gray-300"
                                />
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleInputChange}
                                    required
                                    disabled={actionLoading}
                                    className="px-3 py-2 border-2 border-black bg-white disabled:bg-gray-300 disabled:text-gray-600 focus:outline-none focus:border-gray-600"
                                >
                                    <option value="">Select Role</option>
                                    {getAvailableRoles().map(role => (
                                        <option key={role} value={role}>
                                            {getRoleLabel(role)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="Email"
                                required
                                disabled={actionLoading}
                                className="w-full px-3 py-2 border-2 border-black bg-white disabled:bg-gray-300 disabled:text-gray-600 focus:outline-none focus:border-gray-600"
                            />
                            {!editingEmployee && (
                                <p className="text-xs text-gray-600 mt-2">
                                    * User will set their password on first login
                                    {selectedBusiness && (
                                        <span className="block mt-1 text-blue-600">
                                            * Will be assigned to {selectedBusiness.name}
                                        </span>
                                    )}
                                </p>
                            )}
                        </div>

                        <div className="flex gap-3">
                            {editingEmployee && (
                                <button 
                                    onClick={handleDeleteClick}
                                    disabled={actionLoading}
                                    className="px-5 py-2 bg-red-500 text-white font-medium hover:bg-red-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {actionLoading ? 'Deleting...' : 'Delete'}
                                </button>
                            )}
                            {editingEmployee && (
                                <button 
                                    onClick={handleResetPasswordClick}
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-gray-400 text-white font-medium hover:bg-gray-500 transition whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Reset Password
                                </button>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="ml-auto px-6 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {actionLoading ? 'Saving...' : (editingEmployee ? 'Update' : 'Create')}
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

export default Staff;