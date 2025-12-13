import express from "express";
import * as placesController from "../controllers/places.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";


const router = express.Router();

router.use(protectRoute);


router.get("/", placesController.getPlaces);

router.get("/next-free", placesController.getNextFreePlace);

export default router;
