import express from "express";
import { createReservation, getReservationsByPeriod } from "../controllers/reservations.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { getAllReservations } from "../controllers/reservations.controller.js";
import { updateReservation } from "../controllers/reservations.controller.js";
import { getUpcomingReservationsCount } from "../controllers/reservations.controller.js";

const router = express.Router();

// all routes here are protected
router.use(protectRoute);

router.post("/", createReservation);
router.get("/by-period", getReservationsByPeriod);
router.get("/", protectRoute, getAllReservations);
router.get("/upcoming", protectRoute, getUpcomingReservationsCount);
router.put("/:id", protectRoute, updateReservation);

export default router;
