import express from "express";
import * as placesController from "../controllers/places.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.use(protectRoute);

// GET /api/places
router.get("/", placesController.getPlaces);

// GET /api/places/occupied?startTime=...&endTime=...
router.get("/occupied", placesController.getOccupiedPlaces);

// GET /api/places/next-free
router.get("/next-free", placesController.getNextFreePlace);

export default router;