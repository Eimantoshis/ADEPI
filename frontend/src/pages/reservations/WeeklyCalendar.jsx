import { useEffect, useState } from "react";
import { fetchReservationsByPeriod } from "../../api/reservationsApi";

function formatDate(d) {
    if (!d) return "";
    return new Date(d).toISOString().substring(0, 10);
}

export default function WeeklyCalendar({ user, onSelectReservation, onSelectEmptySlot, refreshKey }) {
    const [currentWeekStart, setCurrentWeekStart] = useState(getMonday(new Date()));
    const [reservations, setReservations] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        loadWeekReservations();
    }, [currentWeekStart, refreshKey, user]);

    async function loadWeekReservations() {
        if (!user) {
            console.warn('WeeklyCalendar: No user provided');
            return;
        }
        
        try {
            setIsLoading(true);
            const start = currentWeekStart.toISOString();
            const weekEnd = new Date(addDays(currentWeekStart, 6));
            weekEnd.setHours(23, 59, 59, 999);
            const end = weekEnd.toISOString();

            const data = await fetchReservationsByPeriod(start, end);
            setReservations(data || []);
        } catch (error) {
            console.error('Error loading week reservations:', error);
            setReservations([]);
        } finally {
            setIsLoading(false);
        }
    }

    function nextWeek() {
        setCurrentWeekStart(addDays(currentWeekStart, 7));
    }

    function prevWeek() {
        const newWeekStart = addDays(currentWeekStart, -7);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const mondayOfCurrentWeek = getMonday(today);
        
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
    
    const previousWeekStart = addDays(currentWeekStart, -7);
    const previousWeekEnd = addDays(previousWeekStart, 6);
    const canGoPrevious = previousWeekEnd >= today || previousWeekStart >= mondayOfCurrentWeek;

    if (!user) {
        return (
            <div className="mb-8 p-8 bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-2xl text-center">
                <p className="text-slate-400">Calendar requires user authentication</p>
            </div>
        );
    }

    return (
        <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
                <button 
                    className={`px-4 py-2 rounded-lg font-semibold transition ${
                        canGoPrevious 
                            ? 'bg-slate-600 hover:bg-slate-700 text-white' 
                            : 'bg-slate-600/30 text-slate-500 cursor-not-allowed'
                    }`}
                    onClick={prevWeek}
                    disabled={!canGoPrevious}
                >
                    ◀ Previous
                </button>

                <h2 className="text-xl font-bold text-white">
                    Week of {currentWeekStart.toISOString().substring(0, 10)}
                </h2>

                <button 
                    className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition"
                    onClick={nextWeek}
                >
                    Next ▶
                </button>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-7 gap-3">
                    {[...Array(7)].map((_, i) => (
                        <div key={i} className="bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-xl p-3 animate-pulse h-32" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-7 gap-3">
                    {days.map((day, index) => {
                        const dayReservations = getReservationsForDay(day);
                        const isPast = isPastDate(day);

                        return (
                            <div
                                key={index}
                                className={`bg-gradient-to-br from-slate-600/30 to-slate-700/20 backdrop-blur-md border border-slate-500/20 rounded-xl p-3 ${
                                    isPast 
                                        ? 'opacity-50 cursor-not-allowed' 
                                        : onSelectEmptySlot 
                                            ? 'cursor-pointer hover:border-slate-400/30 hover:bg-slate-600/20' 
                                            : 'cursor-default'
                                } transition`}
                                onClick={() => {
                                    if (!isPast && onSelectEmptySlot) {
                                        onSelectEmptySlot(day);
                                    }
                                }}
                            >
                                <h3 className="font-semibold text-white mb-2 text-center">
                                    {day.toLocaleDateString("en-US", { weekday: "short" })}<br />
                                    <span className="text-sm text-slate-300">
                                        {day.toISOString().substring(0, 10)}
                                    </span>
                                </h3>

                                {dayReservations.length === 0 ? (
                                    <p className="text-slate-400 text-sm text-center">No data</p>
                                ) : (
                                    dayReservations.map((res) => (
                                        <div
                                            key={res.id}
                                            className={`p-2 mb-1 bg-blue-500/20 border border-blue-400/30 text-blue-200 rounded-lg transition text-sm ${
                                                onSelectReservation ? 'cursor-pointer hover:bg-blue-500/30' : 'cursor-default'
                                            }`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (onSelectReservation) {
                                                    onSelectReservation(res);
                                                }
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
            )}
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