import express from "express";
import * as orderController from "../controllers/orders.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";


const router = express.Router();

router.use(protectRoute);


router.get("/", orderController.getOrders);

router.get("/:orderId", orderController.getOrderById);

router.post("/", orderController.createOrder);

router.put("/:orderId", orderController.updateOrder);

export default router;
