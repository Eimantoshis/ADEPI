import express from 'express';
import * as taxController from '../controllers/tax.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from "../middleware/restrictTo.js";

const router = express.Router();




// All routes are protected
router.use(protectRoute);

// All routes below this line are restricted to business admins
router.use(restrictTo("BUSINESS_ADMIN", "MANAGER"));



// Get all products for logged-in user's business
router.get('/', taxController.getTaxes);

router.get('/:taxId', taxController.getTaxById);

router.post('/', taxController.createTax);

router.put('/:taxId', taxController.updateTax);

router.delete('/:taxId', taxController.deleteTax);

export default router;
