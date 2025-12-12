import express from "express";
import { getPlacesByBusiness } from "../controllers/places.controller.js";
import { getOccupiedPlaces } from "../controllers/places.controller.js";

const router = express.Router();

router.get(
    "/businesses/:businessId/places",
    getPlacesByBusiness
);

router.get(
    "/businesses/:businessId/places/occupied",
    getOccupiedPlaces
);

export default router;