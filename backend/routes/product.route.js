import express from 'express';
import * as productController from '../controllers/products.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from "../middleware/restrictTo.js";

const router = express.Router();

// All routes are protected
router.use(protectRoute);

/**
 * 🔹 PRODUCTS FOR RESERVATIONS
 * (without variations, without quantity)
 */
router.get(
    "/reservations",
    productController.getProductsForReservations
);

/**
 * 🔹 GET PRODUCTS
 */
router.get('/', productController.getProducts);

router.get('/:productId', productController.getProductById);

/**
 * 🔹 MANAGER ONLY
 */
router.use(restrictTo("MANAGER"));

router.post('/', productController.createProduct);
router.put('/:productId', productController.updateProduct);
router.delete('/:productId', productController.deleteProduct);

export default router;