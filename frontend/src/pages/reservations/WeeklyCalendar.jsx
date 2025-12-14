import { useEffect, useState } from "react";
import { fetchReservationsByPeriod } from "../../api/reservationsApi";

function formatDate(d) {
    if (!d) return "";
    return new Date(d).toISOString().substring(0, 10);
}

export default function WeeklyCalendar({ businessId, onSelectReservation, onSelectEmptySlot, refreshKey }) {
    const [currentWeekStart, setCurrentWeekStart] = useState(getMonday(new Date()));
    const [reservations, setReservations] = useState([]);

    useEffect(() => {
        loadWeekReservations();
    }, [currentWeekStart, refreshKey]);

    async function loadWeekReservations() {
        const start = currentWeekStart.toISOString();
        const end = addDays(currentWeekStart, 6).toISOString();

        const data = await fetchReservationsByPeriod(
            businessId,
            start,
            end
        );
        setReservations(data);
    }

    function nextWeek() {
        setCurrentWeekStart(addDays(currentWeekStart, 7));
    }

    function prevWeek() {
        setCurrentWeekStart(addDays(currentWeekStart, -7));
    }

    function getReservationsForDay(dayDate) {
        return reservations.filter(r => {
            const d = new Date(r.startTime);
            return (
                d.getFullYear() === dayDate.getFullYear() &&
                d.getMonth() === dayDate.getMonth() &&
                d.getDate() === dayDate.getDate()
            );
        });
    }

    const days = [...Array(7)].map((_, i) => addDays(currentWeekStart, i));

    return (
        <div className="mb-6">
            {/* Header with week navigation */}
            <div className="flex justify-between items-center mb-4">
                <button className="px-3 py-1 bg-gray-300 rounded" onClick={prevWeek}>
                    ◀ Previous
                </button>

                <h2 className="text-xl font-bold">
                    Week of {currentWeekStart.toISOString().substring(0, 10)}
                </h2>

                <button className="px-3 py-1 bg-gray-300 rounded" onClick={nextWeek}>
                    Next ▶
                </button>
            </div>

            {/* Week grid */}
            <div className="grid grid-cols-7 gap-2">
                {days.map((day, index) => {
                    const dayReservations = getReservationsForDay(day);

                    return (
                        <div
                            key={index}
                            className="border rounded p-2 cursor-pointer hover:bg-gray-50"
                            onClick={() => onSelectEmptySlot(day)}
                        >
                            <h3 className="font-semibold mb-2">
                                {day.toLocaleDateString("lt-LT", { weekday: "short" })}<br />
                                {day.toISOString().substring(0, 10)}
                            </h3>

                            {dayReservations.length === 0 ? (
                                <p className="text-gray-500 text-sm">No data</p>
                            ) : (
                                dayReservations.map((res) => (
                                    <div
                                        key={res.id}
                                        className="p-1 mb-1 bg-blue-100 rounded hover:bg-blue-200"
                                        onClick={(e) => {
                                            e.stopPropagation(); // prevents triggering empty-slot click
                                            onSelectReservation(res);
                                        }}
                                    >
                                        {formatTime(res.startTime)} — {res.name}
                                    </div>
                                ))
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// Utility helpers
function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function getMonday(d) {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
}

function formatTime(dateString) {
    return new Date(dateString).toLocaleTimeString("lt-LT", {
        hour: "2-digit",
        minute: "2-digit"
    });
}