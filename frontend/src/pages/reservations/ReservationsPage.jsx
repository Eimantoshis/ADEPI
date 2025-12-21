import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Plus, Trash2, AlertCircle, X, Eye } from "lucide-react";
import ReservationModal from "./ReservationModal";
import { fetchUpcomingReservations, deleteReservation } from "../../api/reservationsApi";
import WeeklyCalendar from "./WeeklyCalendar";

function formatReservationTime(startISO, endISO) {
    const start = new Date(startISO);
    const end = new Date(endISO);

    const date = start.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    const startTime = start.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    const endTime = end.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    return `${date}, ${startTime}–${endTime}`;
}

function formatDateForDeleteModal(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

function formatTimeForDeleteModal(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
    });
}

const canManageReservations = (user) => {
    if (!user) return false;
    const allowedRoles = ['WORKER', 'MANAGER', 'SUPER_ADMIN'];
    return allowedRoles.includes(user.role);
};

const canDeleteReservations = (user) => {
    if (!user) return false;
    const allowedRoles = ['MANAGER', 'SUPER_ADMIN'];
    return allowedRoles.includes(user.role);
};

const isBusinessAdmin = (user) => {
    return user?.role === 'BUSINESS_ADMIN';
};

export default function ReservationsPage({ user }) {
    const [reservations, setReservations] = useState([]);
    const [openModal, setOpenModal] = useState(false);
    const [selectedReservation, setSelectedReservation] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const [isDeleting, setIsDeleting] = useState(false);
    
    // Modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [reservationToDelete, setReservationToDelete] = useState(null);
    const [showSuccessPopup, setShowSuccessPopup] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    
    const isAdmin = isBusinessAdmin(user);
    const canManage = canManageReservations(user) && !isAdmin;
    const canDelete = canDeleteReservations(user) && !isAdmin;
    
    useEffect(() => {
        loadReservations();
    }, []);

    useEffect(() => {
        if (showSuccessPopup) {
            const timer = setTimeout(() => {
                setShowSuccessPopup(false);
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [showSuccessPopup]);

    async function loadReservations() {
        const data = await fetchUpcomingReservations(); 
        setReservations(data);
    }

    function showSuccess(message) {
        setSuccessMessage(message);
        setShowSuccessPopup(true);
    }

    function openCreateModal(selectedDate) {
        if (!canManage) return;
        setSelectedReservation({ presetDate: selectedDate });
        setOpenModal(true);
    }

    function openEditModal(r) {
        if (!canManage) return;
        setSelectedReservation(r);
        setOpenModal(true);
    }

    function handleOpenDeleteModal(reservation, e) {
        if (!canDelete) return;
        e.stopPropagation();
        setReservationToDelete(reservation);
        setShowDeleteModal(true);
    }

    async function handleConfirmDelete() {
        if (!reservationToDelete) return;

        try {
            setIsDeleting(true);
            await deleteReservation(reservationToDelete.id);
            
            setReservations(prev => prev.filter(r => r.id !== reservationToDelete.id));
            
            setRefreshKey(k => k + 1);
            
            setShowDeleteModal(false);
            setReservationToDelete(null);
            showSuccess("Reservation deleted successfully");
            
        } catch (error) {
            console.error("Error deleting reservation:", error);
            alert(error.response?.data?.error || "Failed to delete reservation");
        } finally {
            setIsDeleting(false);
        }
    }

    function handleCloseDeleteModal() {
        if (!isDeleting) {
            setShowDeleteModal(false);
            setReservationToDelete(null);
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-700 to-slate-900">
            <div className="max-w-7xl mx-auto px-8 py-6">
                <button
                    onClick={() => window.history.back()}
                    className="flex items-center text-slate-300 hover:text-white mb-6 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back to Dashboard
                </button>

                <WeeklyCalendar
                    user={user}
                    onSelectReservation={canManage ? (r) => openEditModal(r) : undefined}
                    onSelectEmptySlot={canManage ? (date) => openCreateModal(date) : undefined}
                    refreshKey={refreshKey}
                />

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">
                            {isAdmin ? 'All Businesses - Upcoming Reservations' : 'Upcoming Reservations'}
                        </h1>
                        <p className="text-sm text-slate-300">
                            Total: {reservations.length} {reservations.length === 1 ? 'reservation' : 'reservations'}
                        </p>
                        {isAdmin && (
                            <p className="text-sm text-amber-300 mt-1">
                                View-only mode: Managing reservations is disabled for Business Admins
                            </p>
                        )}
                    </div>
                    
                    {canManage ? (
                        <button
                            onClick={() => openCreateModal()}
                            className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all flex items-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Create New Reservation
                        </button>
                    ) : (
                        <div className="px-6 py-2.5 bg-slate-700/50 text-slate-400 font-semibold rounded-lg flex items-center gap-2 border border-slate-600/50">
                            <Eye className="w-5 h-5" />
                            View Only
                        </div>
                    )}
                </div>

                {reservations.length === 0 ? (
                    <div className="text-center py-16 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl">
                        <Calendar className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <p className="text-slate-300 text-lg">No upcoming reservations</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {reservations.map((r) => (
                            <div
                                key={r.id}
                                className={`group bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 transition-all relative ${
                                    canManage ? 'cursor-pointer hover:bg-slate-600/20' : ''
                                }`}
                                onClick={() => canManage && openEditModal(r)}
                            >
                                {/* Delete button - only show if user has permission */}
                                {canDelete && (
                                    <div className="absolute top-4 right-4">
                                        <button
                                            onClick={(e) => handleOpenDeleteModal(r, e)}
                                            disabled={isDeleting}
                                            className="p-2 bg-red-700/80 hover:bg-red-600 text-red-300 hover:text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                            title="Delete reservation"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}

                                <div className={`${canDelete ? 'pr-12' : ''}`}>
                                    {/* Business name badge for admins */}
                                    {isAdmin && r.business && (
                                        <div className="mb-3">
                                            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-500/20 text-blue-200 border border-blue-400/30">
                                                {r.business.name}
                                            </span>
                                        </div>
                                    )}
                                    
                                    <div className="font-semibold text-xl text-white mb-2">
                                        {formatReservationTime(r.startTime, r.endTime)}
                                    </div>
                                    <div className="text-slate-300 mb-1">
                                        <span className="font-medium">Name:</span> {r.name}
                                    </div>
                                    <div className="text-slate-300 mb-1">
                                        <span className="font-medium">Guests:</span> {r.numberOfPeople || "Not specified"}
                                    </div>
                                    {r.places?.length > 0 && (
                                        <div className="text-slate-300 mt-2">
                                            <span className="font-medium">Places:</span> {r.places.map(p => p.placeName).join(', ')}
                                        </div>
                                    )}
                                    {r.request && (
                                        <div className="text-slate-300 italic">
                                            <span className="font-medium not-italic">Special Request:</span> {r.request}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {openModal && canManage && (
                    <ReservationModal
                        reservation={selectedReservation}
                        close={() => {
                            setOpenModal(false);
                            loadReservations();
                            setRefreshKey(k => k + 1);
                        }}
                        refreshKey={refreshKey}
                        user={user}
                    />
                )}

                {/* Delete Confirmation Modal */}
                {showDeleteModal && reservationToDelete && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                        <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl max-w-md w-full border border-slate-500/30 p-6">
                            <div className="flex items-center mb-4">
                                <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center mr-4 border border-red-400/30">
                                    <AlertCircle className="w-6 h-6 text-red-300" />
                                </div>
                                <h3 className="text-xl font-semibold text-white">
                                    Delete Reservation
                                </h3>
                            </div>
                            
                            <p className="text-slate-200 mb-4 ml-16">
                                Are you sure you want to delete this reservation? This action cannot be undone.
                            </p>

                            {/* Reservation details */}
                            <div className="bg-white/10 rounded-lg p-4 mb-6 space-y-3">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium text-white">{reservationToDelete.name}</span>
                                </div>
                                
                                <div className="flex items-start gap-2">
                                    <div>
                                        <div className="text-white font-medium">
                                            {formatDateForDeleteModal(reservationToDelete.startTime)}
                                        </div>
                                        <div className="text-slate-300 text-sm">
                                            {formatTimeForDeleteModal(reservationToDelete.startTime)} - {formatTimeForDeleteModal(reservationToDelete.endTime)}
                                        </div>
                                    </div>
                                </div>
                                
                                {reservationToDelete.numberOfPeople && (
                                    <div className="text-slate-300">
                                        {reservationToDelete.numberOfPeople} {reservationToDelete.numberOfPeople === 1 ? 'person' : 'people'}
                                    </div>
                                )}
                            </div>
                            
                            <div className="flex justify-end gap-3">
                                <button
                                    onClick={handleCloseDeleteModal}
                                    disabled={isDeleting}
                                    className="px-5 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleConfirmDelete}
                                    disabled={isDeleting}
                                    className="px-5 py-2 font-semibold text-white transition rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                >
                                    {isDeleting ? (
                                        <>
                                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                            </svg>
                                            Deleting...
                                        </>
                                    ) : (
                                        'Delete Reservation'
                                    )}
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
                                <svg className="w-6 h-6 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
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
            </div>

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