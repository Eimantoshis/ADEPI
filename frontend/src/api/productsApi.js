import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true
});

export async function fetchProductsForReservations() {
    const res = await api.get("/products/reservations");
    return res.data.products;
}