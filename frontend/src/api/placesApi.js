import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true
});

export async function fetchPlaces() {
    const res = await api.get("/places");
    return res.data.places;
}

export async function fetchOccupiedPlaces(
    startTime,
    endTime,
    excludeReservationId
) {
    const params = new URLSearchParams({
        startTime,
        endTime
    });

    if (excludeReservationId) {
        params.append("excludeReservationId", excludeReservationId);
    }

    const res = await api.get(
        `/places/occupied?${params.toString()}`
    );

    return res.data.occupiedPlaces;
}
