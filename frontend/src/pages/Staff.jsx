import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, ArrowLeft } from 'lucide-react';

function Staff({ user }) {
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [showModal, setShowModal] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        surname: '',
        email: '',
        salary: '',
        permissionLevel: ''
    });

    // Determine page title and default permission level based on user
    const getPageConfig = () => {
        if (user.permissionLevel === 100) {
            return {
                title: 'Business Owners',
                buttonText: 'Create New Owner',
                defaultPermission: '50'
            };
        } else if (user.permissionLevel === 50) {
            return {
                title: 'Employees',
                buttonText: 'Create New Employee',
                defaultPermission: '10'
            };
        }
        return {
            title: 'Staff',
            buttonText: 'Create New Staff',
            defaultPermission: '10'
        };
    };

    const pageConfig = getPageConfig();


    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            setLoading(true);
            const res = await fetch('/api/auth/users', {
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

    const handleCreateNew = () => {
        setError('');
        setEditingEmployee(null);
        setFormData({
            name: '',
            surname: '',
            email: '',
            salary: '',
            permissionLevel: pageConfig.defaultPermission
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
            permissionLevel: employee.permissionLevel.toString()
        });
        setShowModal(true);
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSave = async () => {
        setError('');
        
        try {
            if (editingEmployee) {
                setError('Update functionality not yet implemented');
                return;
            } else {
                // Create new user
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
                        permissionLevel: parseInt(formData.permissionLevel),
                        businessId: user.permissionLevel === 100 ? null : user.businessId
                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.error || 'Failed to create user');
                }

                await fetchEmployees();
                setShowModal(false);
            }
        } catch (error) {
            setError(error.message || 'Failed to save user');
        }
    };

    const handleDelete = async () => {
        if (!editingEmployee) return;
        setError('');
        try {
            setError('Delete functionality not yet implemented');
        } catch (error) {
            setError(error.message || 'Failed to delete user');
        }
    };

    const handleResetPassword = async () => {
        if (!editingEmployee) return;
        setError('');
        try {
            setError('Reset password functionality not yet implemented');
        } catch (error) {
            setError(error.message || 'Failed to reset password');
        }
    };

    const getPermissionLabel = (level) => {
        if (level >= 50) return 'Owner';
        if (level >= 30) return 'Manager';
        if (level >= 10) return 'Worker';
        return `Level ${level}`;
    };

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            {/* Header */}
            <div className="max-w-4xl mx-auto mb-8">
                <button 
                    onClick={() => navigate('/')}
                    className="flex items-center text-gray-700 hover:text-gray-900 mb-6"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back
                </button>

                {error && (
                    <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        {error}
                    </div>
                )}
                
                <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center space-x-8">
                        <h1 className="text-2xl font-semibold">{pageConfig.title}</h1>
                        <span className="text-gray-600">Total: {employees.length}</span>
                    </div>
                    <button 
                        onClick={handleCreateNew}
                        className="px-6 py-2 border-2 border-black rounded-full hover:bg-gray-100 transition font-medium"
                    >
                        {pageConfig.buttonText}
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
                                    <div className="flex items-start space-x-4">
                                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                                            <User className="w-6 h-6 text-gray-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-lg mb-1">
                                                {employee.name} {employee.surname}
                                            </h3>
                                            <p className="text-gray-500 text-sm">{employee.email}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-gray-700 font-medium">
                                            {getPermissionLabel(employee.permissionLevel)}
                                        </span>
                                        <p className="text-gray-500 text-xs">
                                            Level: {employee.permissionLevel}
                                        </p>
                                        {employee.salary && (
                                            <p className="text-gray-500 text-sm">
                                                ${parseFloat(employee.salary).toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 flex items-center justify-center p-4 z-50" style={{ backgroundColor: 'rgba(180, 180, 180, 0.9)' }}>
                    <div className="bg-gray-200 p-6 max-w-md w-full relative">
                        <button 
                            onClick={() => {
                                setShowModal(false);
                                setError('');
                            }}
                            className="mb-4 flex items-center text-gray-700 hover:text-gray-900"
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
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600"
                                />
                                <input
                                    type="text"
                                    name="surname"
                                    value={formData.surname}
                                    onChange={handleInputChange}
                                    placeholder="Surname"
                                    required
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600"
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
                                    className="px-3 py-2 border-2 border-black bg-white focus:outline-none focus:border-gray-600"
                                />
                                <input
                                    type="number"
                                    name="permissionLevel"
                                    value={formData.permissionLevel}
                                    onChange={handleInputChange}
                                    placeholder="Permission Level"
                                    min="1"
                                    max={user.permissionLevel - 1}
                                    required
                                    disabled={editingEmployee}
                                    className="px-3 py-2 border-2 border-black bg-white disabled:bg-gray-300 disabled:text-gray-600 focus:outline-none focus:border-gray-600"
                                />
                            </div>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="Email"
                                required
                                disabled={editingEmployee}
                                className="w-full px-3 py-2 border-2 border-black bg-white disabled:bg-gray-300 disabled:text-gray-600 focus:outline-none focus:border-gray-600"
                            />
                            {!editingEmployee && (
                                <p className="text-xs text-gray-600 mt-2">
                                    * User will set their password on first login
                                </p>
                            )}
                        </div>

                        <div className="flex gap-3">
                            {editingEmployee && (
                                <button 
                                    onClick={handleDelete}
                                    className="px-5 py-2 bg-red-500 text-white font-medium hover:bg-red-600 transition"
                                >
                                    Delete
                                </button>
                            )}
                            {editingEmployee && (
                                <button 
                                    onClick={handleResetPassword}
                                    className="px-4 py-2 bg-gray-400 text-white font-medium hover:bg-gray-500 transition whitespace-nowrap"
                                >
                                    Reset Password
                                </button>
                            )}
                            <button 
                                onClick={handleSave}
                                className="ml-auto px-6 py-2 bg-green-500 text-white font-medium hover:bg-green-600 transition"
                            >
                                {editingEmployee ? 'Update' : 'Create'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Staff;