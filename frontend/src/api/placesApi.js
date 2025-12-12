import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true
});

export async function fetchPlaces(businessId) {
    const res = await api.get(
        `/businesses/${businessId}/places`
    );
    return res.data;
}

export async function fetchOccupiedPlaces(
    businessId,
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
        `/businesses/${businessId}/places/occupied?${params.toString()}`
    );

    return res.data;
}
