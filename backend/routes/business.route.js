import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { 
    createBusiness, 
    getAllBusinesses, 
    getBusinessById, 
    updateBusiness, 
    deleteBusiness,
    getBusinessUsers,
    transferBusinessOwnership,
    getBusinessPlaces,
    getStaffMonthlyTips,
    getBusinessSectorByUser
} from "../controllers/business.controller.js";


const router = express.Router();

// All routes require authentication
router.use(protectRoute);

router.get(
    "/:id/staff-monthly-tips",
    getStaffMonthlyTips
);

router.get("/sector", getBusinessSectorByUser);
router.post("/", createBusiness);
router.get("/", getAllBusinesses);
router.get("/:id", getBusinessById);
router.put("/:id", updateBusiness);
router.delete("/:id", deleteBusiness);
router.get("/:id/users", getBusinessUsers);
router.post("/:id/transfer", transferBusinessOwnership);
router.get("/:businessId/places", getBusinessPlaces);

export default router;