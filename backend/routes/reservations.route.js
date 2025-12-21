import express from "express";
import {
    createReservation,
    getReservationsByPeriod,
    getAllReservations,
    getUpcomingReservations,
    getUpcomingReservationsCount,
    updateReservation,
    deleteReservation
} from "../controllers/reservations.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.use(protectRoute);

router.post("/", createReservation);
router.get("/by-period", getReservationsByPeriod);
router.get("/", getAllReservations);
router.get("/upcoming", getUpcomingReservations); 
router.get("/upcoming-count", getUpcomingReservationsCount); 
router.put("/:id", updateReservation);
router.delete("/:id", deleteReservation); 

export default router;