import express from 'express';
import * as discountController from '../controllers/discounts.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from '../middleware/restrictTo.js';

const router = express.Router();

// All routes protected
router.use(protectRoute);

// Only business admins & managers
router.use(restrictTo("BUSINESS_ADMIN", "MANAGER"));

router.get('/', discountController.getDiscounts);
router.get('/:discountId', discountController.getDiscountById);
router.post('/', discountController.createDiscount);
router.put('/:discountId', discountController.updateDiscount);
router.delete('/:discountId', discountController.deleteDiscount);

router.get("/active", protectRoute, discountController.getActiveDiscounts);

export default router;
