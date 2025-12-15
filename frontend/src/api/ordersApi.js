import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:3000/api",
    withCredentials: true
});

export async function fetchMyMonthlyTips() {
    const res = await api.get("/orders/my-monthly-tips");
    return res.data;
}
