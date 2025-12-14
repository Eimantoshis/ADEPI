import { useEffect, useState } from "react";
import ReservationModal from "./ReservationModal";
import { fetchReservations } from "../../api/reservationsApi";
import { BackButton } from "../../components/BackButton";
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
        <div className="p-6">
            <BackButton />

            <WeeklyCalendar
                businessId="939b2325-501f-4f5e-a9bd-e1272e04263e"
                onSelectReservation={(r) => openEditModal(r)}
                onSelectEmptySlot={(date) => openCreateModal(date)}
                refreshKey={refreshKey}
            />

            <h1 className="text-3xl font-bold mb-4">Upcoming Reservations</h1>

            <button
                onClick={openCreateModal}
                className="bg-blue-600 text-white px-4 py-2 rounded-md mb-4"
            >
                Create New Reservation
            </button>

            <div className="border rounded-lg">
                {reservations.map((r) => (
                    <div
                        key={r.id}
                        className="p-4 border-b cursor-pointer hover:bg-gray-100"
                        onClick={() => openEditModal(r)}
                    >
                        <div className="font-semibold text-lg mb-1">
                            {formatReservationTime(r.startTime, r.endTime)}
                        </div>
                        <div className="text-gray-600 mb-1">
                            <span className="font-medium">Name:</span> {r.name}
                        </div>
                        {r.request && (
                            <div className="text-gray-600 italic">
                                <span className="font-medium not-italic">Request:</span> {r.request}
                            </div>
                        )}
                    </div>
                ))}
            </div>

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
    );
}