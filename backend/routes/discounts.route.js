import express from 'express';
import * as discountController from '../controllers/discounts.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from '../middleware/restrictTo.js';

const router = express.Router();

// All routes protected
router.use(protectRoute);

router.get("/active", discountController.getActiveDiscounts);

// Only business admins & managers for management routes
router.use(restrictTo("BUSINESS_ADMIN", "MANAGER"));

router.get('/', discountController.getDiscounts);
router.get('/:discountId', discountController.getDiscountById);
router.post('/', discountController.createDiscount);
router.put('/:discountId', discountController.updateDiscount);
router.delete('/:discountId', discountController.deleteDiscount);

export default router;
