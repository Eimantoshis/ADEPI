import { useState, useEffect } from 'react';
import { User, ArrowLeft, AlertCircle, CheckCircle, X, Building2 } from 'lucide-react';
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
        <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
            <div className="max-w-6xl mx-auto px-8 py-6">
                <button
                    onClick={handleBack}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to {selectedBusiness ? 'Business' : 'Dashboard'}
                </button>

                {error && !showModal && (
                    <div className="mb-6 bg-red-500/20 backdrop-blur-md border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                        {error}
                    </div>
                )}
                
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">{getPageTitle()}</h1>
                        <p className="text-sm text-slate-300">
                            Total: {employees.length} {employees.length === 1 ? 'employee' : 'employees'}
                        </p>
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all"
                    >
                        {getButtonText()}
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-12">
                        <p className="text-slate-300">Loading employees...</p>
                    </div>
                ) : employees.length === 0 ? (
                    <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
                        <User className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-300 text-lg">No employees yet. Create your first one!</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {employees.map((employee) => (
                            <div 
                                key={employee.id}
                                onClick={() => handleEmployeeClick(employee)}
                                className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 cursor-pointer hover:bg-slate-600/20 transition"
                            >
                                <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                                    <div className="flex items-start space-x-4 flex-1">
                                        <div className="w-12 h-12 rounded-2xl bg-slate-500/30 flex items-center justify-center flex-shrink-0">
                                            <User className="w-7 h-7 text-white opacity-90" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-semibold text-xl mb-1 text-white">
                                                {employee.name} {employee.surname}
                                            </h3>
                                            <p className="text-slate-300 text-sm mb-2">{employee.email}</p>
                                            
                                            {employee.role === 'BUSINESS_ADMIN' && employee.ownedBusinesses && employee.ownedBusinesses.length > 0 && (
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    {employee.ownedBusinesses.map((business) => (
                                                        <div 
                                                            key={business.id}
                                                            className="inline-flex items-center bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-xs font-medium border border-blue-400/30"
                                                        >
                                                            <Building2 className="w-3 h-3 mr-1" />
                                                            {business.name}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            
                                            {(employee.role === 'MANAGER' || employee.role === 'WORKER') && employee.employerBusiness && (
                                                <div className="inline-flex items-center bg-slate-500/30 text-slate-200 px-3 py-1 rounded-full text-xs font-medium mt-2">
                                                    <Building2 className="w-3 h-3 mr-1" />
                                                    {employee.employerBusiness.name}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right md:ml-4 flex-shrink-0">
                                        <span className="text-white font-semibold">
                                            {getRoleLabel(employee.role)}
                                        </span>
                                        {employee.salary && (
                                            <p className="text-slate-300 text-sm mt-1">
                                                ${parseFloat(employee.salary).toLocaleString()}
                                            </p>
                                        )}
                                        {selectedBusiness && employee.role === 'WORKER' && (
                                            <p className="text-green-400 text-sm mt-1 font-medium">
                                                Tips this month: €{(monthlyTips[employee.id] ?? 0).toFixed(2)}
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
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                        <h2 className="text-2xl font-bold text-white mb-6">
                            {editingEmployee ? 'Edit Employee' : 'Create New Employee'}
                        </h2>

                        {error && (
                            <div className="mb-4 bg-red-500/20 border border-red-500/40 text-red-100 px-4 py-3 rounded-xl">
                                {error}
                            </div>
                        )}

                        <div className="flex justify-center mb-6">
                            <div className="w-20 h-20 rounded-full bg-slate-500/30 flex items-center justify-center">
                                <User className="w-10 h-10 text-white opacity-90" />
                            </div>
                        </div>

                        <div className="space-y-4 mb-6">
                            <div className="grid grid-cols-2 gap-3">
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="Name"
                                    required
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                                <input
                                    type="text"
                                    name="surname"
                                    value={formData.surname}
                                    onChange={handleInputChange}
                                    placeholder="Surname"
                                    required
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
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
                                    className="px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                                />
                                <select
                                    name="role"
                                    value={formData.role}
                                    onChange={handleInputChange}
                                    required
                                    disabled={actionLoading}
                                    className="px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 disabled:opacity-50"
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
                                className="w-full px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-slate-400 disabled:opacity-50"
                            />
                            {!editingEmployee && (
                                <p className="text-xs text-slate-300 mt-2">
                                    * User will set their password on first login
                                    {selectedBusiness && (
                                        <span className="block mt-1 text-blue-300">
                                            * Will be assigned to {selectedBusiness.name}
                                        </span>
                                    )}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-3">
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
                            {editingEmployee && (
                                <>
                                    <button 
                                        onClick={handleDeleteClick}
                                        disabled={actionLoading}
                                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                                    >
                                        Delete
                                    </button>
                                    <button 
                                        onClick={handleResetPasswordClick}
                                        disabled={actionLoading}
                                        className="px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg transition whitespace-nowrap disabled:opacity-50 text-sm"
                                    >
                                        Reset Password
                                    </button>
                                </>
                            )}
                            <button 
                                onClick={handleSave}
                                disabled={actionLoading}
                                className="flex-1 min-w-[100px] px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                            >
                                {actionLoading ? 'Saving...' : (editingEmployee ? 'Update' : 'Create')}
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
                                className={`px-5 py-2 font-semibold text-white transition rounded-lg ${
                                    confirmAction.type === 'delete' 
                                        ? 'bg-red-600 hover:bg-red-700' 
                                        : 'bg-orange-600 hover:bg-orange-700'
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

export default Staff;