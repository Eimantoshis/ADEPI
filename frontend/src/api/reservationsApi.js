import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true
});

export async function fetchReservations() {
    const res = await api.get("/reservations");
    return res.data.reservations;
}

export async function fetchUpcomingReservations() {
    const res = await api.get("/reservations/upcoming");
    return res.data.reservations;
}

export async function createReservation(data) {
    const res = await api.post("/reservations", data);
    return res.data.reservation;
}

export async function updateReservation(id, data) {
    const res = await api.put(`/reservations/${id}`, data);
    return res.data.reservation;
}

export async function fetchReservationsByPeriod( fromDate, toDate) {
    const res = await api.get(
        `/reservations/by-period?fromDate=${fromDate}&toDate=${toDate}`
    );
    return res.data.reservations;
}

export async function deleteReservation(id) {
    const res = await api.delete(`/reservations/${id}`);
    return res.data;
}
