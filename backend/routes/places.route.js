import express from "express";
import {
    getPlaces,
    getOccupiedPlaces,
    getNextFreePlace,
    createPlace,
    deletePlace
} from "../controllers/places.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.use(protectRoute);

// GET /api/places
router.get("/", getPlaces);

// these need to be above as they have parameters


// GET /api/places/occupied?startTime=...&endTime=...
router.get("/occupied", getOccupiedPlaces);

// GET /api/places/next-free
router.get("/next-free", getNextFreePlace);

router.post('/create/:businessId/', createPlace);
router.delete('/delete/:placeId',  deletePlace);



export default router;