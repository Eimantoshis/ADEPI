import express from 'express';
import * as productController from '../controllers/products.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from "../middleware/restrictTo.js";

const router = express.Router();




// All routes are protected
router.use(protectRoute);

// All routes below this line are restricted to managers
// AFTER TESTING REMOVE SUPER_ADMIN FROM THIS !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
router.use(restrictTo("MANAGER", "SUPER_ADMIN"));



// Get all products for logged-in user's business
router.get('/', productController.getProducts);

router.get('/:productId', productController.getProductById);

router.post('/', productController.createProduct);

router.put('/:productId', productController.updateProduct);

router.delete('/:productId', productController.deleteProduct);

export default router;
