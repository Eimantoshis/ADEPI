import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Plus } from "lucide-react";
import ReservationModal from "./ReservationModal";
import { fetchReservations } from "../../api/reservationsApi";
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

export default function ReservationsPage() {
    const [reservations, setReservations] = useState([]);
    const [openModal, setOpenModal] = useState(false);
    const [selectedReservation, setSelectedReservation] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    
    useEffect(() => {
        loadReservations();
    }, []);

    async function loadReservations() {
        const data = await fetchReservations();
        setReservations(data);
    }

    function openCreateModal(selectedDate) {
        setSelectedReservation({ presetDate: selectedDate });
        setOpenModal(true);
    }

    function openEditModal(r) {
        setSelectedReservation(r);
        setOpenModal(true);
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
                    businessId="939b2325-501f-4f5e-a9bd-e1272e04263e"
                    onSelectReservation={(r) => openEditModal(r)}
                    onSelectEmptySlot={(date) => openCreateModal(date)}
                    refreshKey={refreshKey}
                />

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-1">Upcoming Reservations</h1>
                        <p className="text-sm text-slate-300">
                            Total: {reservations.length} {reservations.length === 1 ? 'reservation' : 'reservations'}
                        </p>
                    </div>
                    <button
                        onClick={() => openCreateModal()}
                        className="px-6 py-2.5 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition-all flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        Create New Reservation
                    </button>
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
                                className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 hover:border-slate-400/30 rounded-2xl p-6 cursor-pointer hover:bg-slate-600/20 transition"
                                onClick={() => openEditModal(r)}
                            >
                                <div className="font-semibold text-xl text-white mb-2">
                                    {formatReservationTime(r.startTime, r.endTime)}
                                </div>
                                <div className="text-slate-300 mb-1">
                                    <span className="font-medium">Name:</span> {r.name}
                                </div>
                                {r.request && (
                                    <div className="text-slate-300 italic">
                                        <span className="font-medium not-italic">Request:</span> {r.request}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {openModal && (
                    <ReservationModal
                        reservation={selectedReservation}
                        close={() => {
                            setOpenModal(false);
                            loadReservations();
                            setRefreshKey(k => k + 1);
                        }}
                        refreshKey={refreshKey}
                    />
                )}
            </div>
        </div>
    );
}