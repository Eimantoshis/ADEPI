import { useEffect, useState } from "react";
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

export default function ReservationModal({ reservation, close, refreshKey }) {
    const isEditing = Boolean(reservation?.id);
    const [places, setPlaces] = useState([]);
    const [selectedPlaces, setSelectedPlaces] = useState([]);
    const [occupiedPlaces, setOccupiedPlaces] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]);

    const [form, setForm] = useState({
        date:
            reservation?.startTime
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

            const occupied = await fetchOccupiedPlaces(
                start,
                end,
                reservation?.id
            );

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
        // Round time inputs to nearest 10 minutes
        if (field === "startTime" || field === "finishTime") {
            if (value) {
                const [hours, minutes] = value.split(':');
                const roundedMinutes = Math.round(parseInt(minutes) / 10) * 10;
                const finalMinutes = roundedMinutes === 60 ? '00' : String(roundedMinutes).padStart(2, '0');
                const finalHours = roundedMinutes === 60 ? String((parseInt(hours) + 1) % 24).padStart(2, '0') : hours;
                value = `${finalHours}:${finalMinutes}`;
            }
        }
        setForm((f) => ({ ...f, [field]: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        
        if (!form.date || !form.startTime || !form.finishTime || !form.name || !form.phone) {
            alert("Please fill all required fields");
            return;
        }
        
        const startTimeISO = new Date(`${form.date}T${form.startTime}:00`);
        const endTimeISO = new Date(`${form.date}T${form.finishTime}:00`);
        const now = new Date();
        
        // Prevent reservations in the past
        if (startTimeISO < now) {
            alert("Cannot create a reservation in the past");
            return;
        }
        
        if (endTimeISO <= startTimeISO) {
            alert("Finish time must be after start time");
            return;
        }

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
            alert("Failed to save reservation");
        }
    }

    return (
        <div className="fixed inset-0 bg-white bg-opacity-80 flex justify-center items-center">
            <div className="bg-white p-6 rounded-lg border-2 border-black max-w-2xl w-full max-h-[90vh] overflow-y-auto">

                <WeeklyCalendar
                    selectedDate={form.date}
                    refreshKey={refreshKey}
                    onSelectEmptySlot={(d) => updateField("date", formatDate(d))}
                />

                <h2 className="text-xl font-bold my-4">
                    {isEditing ? "Edit Reservation" : "Add Reservation"}
                </h2>

                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col text-sm font-semibold">
                        Date*
                        <input
                            type="date"
                            value={form.date}
                            min={getTodayString()}
                            onChange={(e) => updateField("date", e.target.value)}
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold">
                        Start Time*
                        <input
                            type="time"
                            value={form.startTime}
                            onChange={(e) => updateField("startTime", e.target.value)}
                            step="600"
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold">
                        Finish Time*
                        <input
                            type="time"
                            value={form.finishTime}
                            onChange={(e) => updateField("finishTime", e.target.value)}
                            step="600"
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold">
                        Name*
                        <input
                            value={form.name}
                            onChange={(e) => updateField("name", e.target.value)}
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold">
                        Phone Number*
                        <input
                            value={form.phone}
                            onChange={(e) => updateField("phone", e.target.value)}
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold col-span-2">
                        Special request
                        <input
                            value={form.request}
                            onChange={(e) => updateField("request", e.target.value)}
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold">
                        Amount of People
                        <input
                            type="number"
                            min="1"
                            value={form.people}
                            onChange={(e) => updateField("people", e.target.value)}
                            className="border rounded p-1"
                        />
                    </label>

                    <label className="flex flex-col text-sm font-semibold col-span-2">
                        Select table(s)
                        <div className="flex flex-wrap gap-2 mt-2">

                            {places.map((place) => {
                                const isSelected = selectedPlaces.includes(place.id);
                                const isOccupied =
                                    occupiedPlaces.includes(place.id) && !isSelected;

                                return (
                                    <button
                                        key={place.id}
                                        type="button"
                                        disabled={isOccupied}
                                        className={`
                px-3 py-1 rounded border
                ${isOccupied
                                            ? "bg-red-200 text-gray-500 cursor-not-allowed"
                                            : isSelected
                                                ? "bg-green-600 text-white"
                                                : "bg-gray-100"}
            `}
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
                    </label>

                    <label className="flex flex-col text-sm font-semibold col-span-2">
                        Select products
                        <div className="flex flex-wrap gap-2 mt-2">
                            {products.map(product => {
                                const selected = selectedProducts.includes(product.id);

                                return (
                                    <button
                                        key={product.id}
                                        type="button"
                                        className={`px-3 py-1 rounded border ${
                                            selected ? "bg-blue-600 text-white" : "bg-gray-100"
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
                    </label>
                </div>

                {/* BUTTONS */}
                <div className="flex justify-between mt-6">
                    <button
                        onClick={close}
                        className="px-4 py-2 bg-gray-300 rounded-md"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={handleSubmit}
                        className="px-4 py-2 bg-green-600 text-white rounded-md"
                    >
                        Submit
                    </button>
                </div>
            </div>
        </div>
    );
}