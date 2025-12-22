import { useEffect, useState, useRef } from "react";
import WeeklyCalendar from "./WeeklyCalendar";
import { createReservation, updateReservation } from "../../api/reservationsApi";
import { fetchPlaces } from "../../api/placesApi";
import { fetchOccupiedPlaces } from "../../api/placesApi";
import { fetchProductsForReservations } from "../../api/productsApi";

function extractLocalTimeISO(dateString) {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });
}

function formatDate(d) {
    if (!d) return "";
    const date = new Date(d);
    if (isNaN(date.getTime())) return "";
    return date.toISOString().substring(0, 10);
}

function getTodayString() {
    return new Date().toISOString().substring(0, 10);
}

function TimeSelect({ value, onChange, label }) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const hoursScrollRef = useRef(null);
    
    const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
    const minutes = ['00', '10', '20', '30', '40', '50'];
    
    const [hour, minute] = value ? value.split(':') : ['', ''];
    
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);
    
    const handleHourClick = (h) => {
        const newTime = `${h}:${minute || '00'}`;
        onChange(newTime);
    };
    
    const handleMinuteClick = (m) => {
        const newTime = `${hour || '00'}:${m}`;
        onChange(newTime);
    };
    
    return (
        <label className="flex flex-col text-sm font-semibold text-slate-200 relative">
            {label}
            <div ref={dropdownRef} className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition text-left flex justify-between items-center"
                >
                    <span>{value || '--:--'}</span>
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </button>
                
                {isOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-slate-700 border border-slate-500/30 rounded-lg shadow-xl overflow-hidden">
                        <div className="flex">
                            {/* Hours column */}
                            <div className="flex-1 border-r border-slate-500/30">
                                <div className="px-3 py-2 bg-slate-600/50 text-slate-300 text-xs font-semibold text-center border-b border-slate-500/30">
                                    Hours
                                </div>
                                <div 
                                    ref={hoursScrollRef}
                                    className="max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full"
                                >
                                    {hours.map((h) => (
                                        <button
                                            key={h}
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleHourClick(h);
                                            }}
                                            className={`w-full px-3 py-2 text-center hover:bg-slate-600 transition ${
                                                hour === h ? 'bg-slate-600 text-white font-semibold' : 'text-slate-200'
                                            }`}
                                        >
                                            {h}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Minutes column */}
                            <div className="flex-1">
                                <div className="px-3 py-2 bg-slate-600/50 text-slate-300 text-xs font-semibold text-center border-b border-slate-500/30">
                                    Minutes
                                </div>
                                <div className="max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full">
                                    {minutes.map((m) => (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                handleMinuteClick(m);
                                            }}
                                            className={`w-full px-3 py-2 text-center hover:bg-slate-600 transition ${
                                                minute === m ? 'bg-slate-600 text-white font-semibold' : 'text-slate-200'
                                            }`}
                                        >
                                            {m}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </label>
    );
}

function Toast({ message, type, onClose }) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const isError = type === 'error';
    
    return (
        <div className="fixed top-4 right-4 z-[70] animate-[slideIn_0.3s_ease-out]">
            <div className="bg-slate-700/95 backdrop-blur-md rounded-xl shadow-lg border border-red-500/40 p-4 flex items-center gap-3 min-w-[300px]">
                <div className={`w-10 h-10 rounded-full ${isError ? 'bg-red-500/20' : 'bg-green-500/20'} flex items-center justify-center flex-shrink-0 border ${isError ? 'border-red-400/30' : 'border-green-400/30'}`}>
                    {isError ? (
                        <svg className="w-6 h-6 text-red-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    ) : (
                        <svg className="w-6 h-6 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    )}
                </div>
                <p className="text-white font-medium flex-1">
                    {message}
                </p>
                <button
                    onClick={onClose}
                    className="text-slate-400 hover:text-slate-200 transition"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

export default function ReservationModal({ reservation, close, refreshKey, user }) {
    const isEditing = Boolean(reservation?.id);
    const [places, setPlaces] = useState([]);
    const [selectedPlaces, setSelectedPlaces] = useState([]);
    const [occupiedPlaces, setOccupiedPlaces] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState(null);

    const [businessSector, setBusinessSector] = useState(null);

    const [form, setForm] = useState({
        date: reservation?.startTime
            ? reservation.startTime.substring(0, 10)
            : reservation?.presetDate
                ? formatDate(reservation.presetDate)
                : "",
        startTime: reservation?.startTime
            ? extractLocalTimeISO(reservation.startTime)
            : "",
        finishTime: reservation?.endTime
            ? extractLocalTimeISO(reservation.endTime)
            : "",
        name: reservation?.name ?? "",
        phone: reservation?.phoneNumber ?? "",
        service: reservation?.service ?? "",
        people: reservation?.numberOfPeople ?? 1,
        request: reservation?.request ?? "",
    });

    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    useEffect(() => {
        const checkBusinessSector = async () => {
            try {
                const res = await fetch('/api/business/sector', {
                    credentials: 'include'
                });

                if (res.ok) {
                    const data = await res.json();
                    setBusinessSector(data.sector);
                } else {
                    setBusinessSector(null);
                }
            } catch (error) {
                console.error('Business sector check failed:', error);
                setBusinessSector(null);
            } finally {
                // setLoading(false);
            }
        }

        if (user && user.role !== "SUPER_ADMIN") {
            checkBusinessSector();
        }
    }, [user]);

    useEffect(() => {
        async function loadPlaces() {
            const data = await fetchPlaces();
            setPlaces(data);
        }
        loadPlaces();
    }, []);

    useEffect(() => {
        if (reservation?.places) {
            setSelectedPlaces(reservation.places.map(p => p.id));
        }
    }, [reservation]);

    useEffect(() => {
        if (!form.startTime || !form.finishTime || !form.date) return;

        async function loadOccupied() {
            const start = new Date(`${form.date}T${form.startTime}:00`).toISOString();
            const end = new Date(`${form.date}T${form.finishTime}:00`).toISOString();

            const occupied = await fetchOccupiedPlaces(start, end, reservation?.id);
            setOccupiedPlaces(occupied);
        }

        loadOccupied();
    }, [form.date, form.startTime, form.finishTime, reservation?.id]);

    useEffect(() => {
        async function loadProducts() {
            try {
                const data = await fetchProductsForReservations();
                setProducts(data);
            } catch (err) {
                console.error("Failed to load products", err);
            }
        }

        loadProducts();
    }, []);

    useEffect(() => {
        if (reservation?.products) {
            setSelectedProducts(reservation.products.map(p => p.id));
        }
    }, [reservation]);

    function updateField(field, value) {
        setForm((f) => ({ ...f, [field]: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        
        if (!form.date || !form.startTime || !form.finishTime || !form.name || !form.phone) {
            showToast("Please fill all required fields");
            return;
        }
        
        const startTimeISO = new Date(`${form.date}T${form.startTime}:00`);
        const endTimeISO = new Date(`${form.date}T${form.finishTime}:00`);
        const now = new Date();
        
        if (startTimeISO < now) {
            showToast("Cannot create a reservation in the past");
            return;
        }
        
        if (endTimeISO <= startTimeISO) {
            showToast("Finish time must be after start time");
            return;
        }

        setIsSubmitting(true);
        
        const payload = {
            name: form.name,
            phoneNumber: form.phone,
            numberOfPeople: Number(form.people),
            startTime: startTimeISO.toISOString(),
            endTime: endTimeISO.toISOString(),
            places: selectedPlaces,
            products: selectedProducts,
            request: form.request || null
        };

        try {
            if (isEditing) {
                await updateReservation(reservation.id, payload);
            } else {
                await createReservation(payload);
            }
            close();
        } catch (err) {
            console.error("Failed to save reservation:", err);
            showToast("Failed to save reservation");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <>
            {toast && (
                <Toast 
                    message={toast.message} 
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
            
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[60] p-4">
                <div className="bg-gradient-to-br from-slate-600/90 to-slate-700/80 backdrop-blur-md rounded-2xl border border-slate-500/30 p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
                    
                    <WeeklyCalendar
                        user={user}
                        selectedDate={form.date}
                        refreshKey={refreshKey}
                        onSelectEmptySlot={(d) => updateField("date", formatDate(d))}
                    />

                    <h2 className="text-2xl font-bold text-white mb-6">
                        {isEditing ? "Edit Reservation" : "Add Reservation"}
                    </h2>

                    <div className="grid grid-cols-2 gap-4 mb-6 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
                        <label className="flex flex-col text-sm font-semibold text-slate-200">
                            Date*
                            <input
                                type="date"
                                value={form.date}
                                min={getTodayString()}
                                onChange={(e) => updateField("date", e.target.value)}
                                className="mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                            />
                        </label>

                        <TimeSelect
                            value={form.startTime}
                            onChange={(value) => updateField("startTime", value)}
                            label="Start Time*"
                        />

                        <TimeSelect
                            value={form.finishTime}
                            onChange={(value) => updateField("finishTime", value)}
                            label="Finish Time*"
                        />

                        <label className="flex flex-col text-sm font-semibold text-slate-200">
                            Name*
                            <input
                                value={form.name}
                                onChange={(e) => updateField("name", e.target.value)}
                                className="mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                            />
                        </label>

                        <label className="flex flex-col text-sm font-semibold text-slate-200">
                            Phone Number*
                            <input
                                value={form.phone}
                                onChange={(e) => updateField("phone", e.target.value)}
                                className="mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                            />
                        </label>

                        <label className="flex flex-col text-sm font-semibold text-slate-200">
                            Amount of People
                            <input
                                type="number"
                                min="1"
                                value={form.people}
                                onChange={(e) => updateField("people", e.target.value)}
                                className="mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-moz-appearance]:textfield"
                            />
                        </label>

                        <label className="flex flex-col text-sm font-semibold text-slate-200 col-span-2">
                            Special request
                            <input
                                value={form.request}
                                onChange={(e) => updateField("request", e.target.value)}
                                className="mt-1 px-4 py-2 bg-slate-700/50 border border-slate-500/30 rounded-lg text-white focus:outline-none focus:border-slate-400 transition"
                            />
                        </label>

                        {businessSector === "CATERING" && (
                        <label className="flex flex-col text-sm font-semibold text-slate-200 col-span-2">
                            Select table(s)
                            <div className="max-h-40 overflow-y-auto mt-2 pr-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
                                <div className="flex flex-wrap gap-2">
                                    {places.map((place) => {
                                        const isSelected = selectedPlaces.includes(place.id);
                                        const isOccupied = occupiedPlaces.includes(place.id) && !isSelected;

                                        return (
                                            <button
                                                key={place.id}
                                                type="button"
                                                disabled={isOccupied}
                                                className={`px-4 py-2 rounded-lg border font-medium transition ${
                                                    isOccupied
                                                        ? "bg-red-500/20 border-red-400/30 text-red-300 cursor-not-allowed"
                                                        : isSelected
                                                            ? "bg-green-600 hover:bg-green-700 border-green-500 text-white"
                                                            : "bg-slate-600/50 border-slate-500/30 text-slate-200 hover:bg-slate-600"
                                                }`}
                                                onClick={() => {
                                                    if (isOccupied) return;
                                                    setSelectedPlaces(prev =>
                                                        prev.includes(place.id)
                                                            ? prev.filter(id => id !== place.id)
                                                            : [...prev, place.id]
                                                    );
                                                }}
                                            >
                                                {place.placeName}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            {occupiedPlaces.length > 0 && (
                                <p className="text-red-400 text-xs mt-2">
                                    Red tables are occupied during selected time
                                </p>
                            )}
                        </label>
                        )}

                        <label className="flex flex-col text-sm font-semibold text-slate-200 col-span-2">
                            Select {businessSector === "CATERING" ? "products" : "services"}
                            <div className="max-h-40 overflow-y-auto mt-2 pr-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-700/30 [&::-webkit-scrollbar-thumb]:bg-slate-500/50 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-slate-500/70">
                                <div className="flex flex-wrap gap-2">
                                    {products.map(product => {
                                        const selected = selectedProducts.includes(product.id);

                                        return (
                                            <button
                                                key={product.id}
                                                type="button"
                                                className={`px-4 py-2 rounded-lg border font-medium transition ${
                                                    selected 
                                                        ? "bg-blue-600 hover:bg-blue-700 border-blue-500 text-white" 
                                                        : "bg-slate-600/50 border-slate-500/30 text-slate-200 hover:bg-slate-600"
                                                }`}
                                                onClick={() =>
                                                    setSelectedProducts(prev =>
                                                        prev.includes(product.id)
                                                            ? prev.filter(id => id !== product.id)
                                                            : [...prev, product.id]
                                                    )
                                                }
                                            >
                                                {product.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </label>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            onClick={close}
                            disabled={isSubmitting}
                            className="px-6 py-2 bg-slate-600 hover:bg-slate-700 text-white font-semibold rounded-lg transition border border-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Cancel
                        </button>

                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[120px]"
                        >
                            {isSubmitting ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Saving...
                                </>
                            ) : (
                                'Submit'
                            )}
                        </button>
                    </div>
                </div>
            </div>
            
            <style>{`
                @keyframes slideIn {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
            `}</style>
        </>
    );
}