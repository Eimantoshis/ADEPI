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
        if (!businessId) return;
        
        const start = currentWeekStart.toISOString();
        const weekEnd = new Date(addDays(currentWeekStart, 6));
        weekEnd.setHours(23, 59, 59, 999);
        const end = weekEnd.toISOString();

        const data = await fetchReservationsByPeriod(
            start,
            end
        );
        setReservations(data);
    }

    function nextWeek() {
        setCurrentWeekStart(addDays(currentWeekStart, 7));
    }

    function prevWeek() {
        const newWeekStart = addDays(currentWeekStart, -7);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const mondayOfCurrentWeek = getMonday(today);
        
        // Allow going back if the new week overlaps with or comes after today
        const newWeekEnd = addDays(newWeekStart, 6);
        if (newWeekEnd >= today || newWeekStart >= mondayOfCurrentWeek) {
            setCurrentWeekStart(newWeekStart);
        }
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

    function isPastDate(date) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const checkDate = new Date(date);
        checkDate.setHours(0, 0, 0, 0);
        return checkDate < today;
    }

    const days = [...Array(7)].map((_, i) => addDays(currentWeekStart, i));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const mondayOfCurrentWeek = getMonday(today);
    
    // Allow previous if the previous week would have at least one future/current day
    const previousWeekStart = addDays(currentWeekStart, -7);
    const previousWeekEnd = addDays(previousWeekStart, 6);
    const canGoPrevious = previousWeekEnd >= today || previousWeekStart >= mondayOfCurrentWeek;

    return (
        <div className="mb-6">
            {/* Header with week navigation */}
            <div className="flex justify-between items-center mb-4">
                <button 
                    className={`px-3 py-1 rounded ${
                        canGoPrevious 
                            ? 'bg-gray-300 hover:bg-gray-400' 
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                    onClick={prevWeek}
                    disabled={!canGoPrevious}
                >
                    ◀ Previous
                </button>

                <h2 className="text-xl font-bold">
                    Week of {currentWeekStart.toISOString().substring(0, 10)}
                </h2>

                <button className="px-3 py-1 bg-gray-300 hover:bg-gray-400 rounded" onClick={nextWeek}>
                    Next ▶
                </button>
            </div>

            {/* Week grid */}
            <div className="grid grid-cols-7 gap-2">
                {days.map((day, index) => {
                    const dayReservations = getReservationsForDay(day);
                    const isPast = isPastDate(day);

                    return (
                        <div
                            key={index}
                            className={`border rounded p-2 ${
                                isPast 
                                    ? 'bg-gray-100 cursor-not-allowed opacity-60' 
                                    : 'cursor-pointer hover:bg-gray-50'
                            }`}
                            onClick={() => !isPast && onSelectEmptySlot(day)}
                        >
                            <h3 className="font-semibold mb-2">
                                {day.toLocaleDateString("en-US", { weekday: "short" })}<br />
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
    return new Date(dateString).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}