import express from "express";
import * as placesController from "../controllers/places.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

/**
 * RESERVATIONS LOGIC
 */
router.get(
    "/businesses/:businessId/places",
    placesController.getPlacesByBusiness
);

router.get(
    "/businesses/:businessId/places/occupied",
    placesController.getOccupiedPlaces
);

/**
 * ORDERS / POS LOGIKA
 */
router.use(protectRoute);

router.get(
    "/places",
    placesController.getPlaces
);

router.get(
    "/places/next-free",
    placesController.getNextFreePlace
);

export default router;