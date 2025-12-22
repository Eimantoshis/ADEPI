import express from 'express';
import {
    getProductsForReservations,
    getProducts,
    getProductsByBusiness,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} from '../controllers/products.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';
import { restrictTo } from "../middleware/restrictTo.js";

const router = express.Router();

router.use(protectRoute);

router.get("/reservations", getProductsForReservations);

router.get('/business/:businessId', getProductsByBusiness);
router.get('/:productId', getProductById);
router.get('/', getProducts);

router.use(restrictTo("MANAGER"));

router.post('/', createProduct);
router.put('/:productId', updateProduct);
router.delete('/:productId', deleteProduct);

export default router;