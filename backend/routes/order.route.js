import express from "express";
import * as orderController from "../controllers/orders.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";


const router = express.Router();

router.use(protectRoute);

router.get(
    "/my-monthly-tips",
    orderController.getMyMonthlyTips
);

router.get("/", orderController.getOrders);

router.get("/closed", orderController.getClosedOrders);

router.get("/todaysOrdersStats", orderController.getTodaysOrdersStats);

router.get("/todaysSales", orderController.getTodaysSales);

router.get("/:orderId", orderController.getOrderById);

router.post("/", orderController.createOrder);

router.put("/:orderId", orderController.updateOrder);

router.put("/closed/:orderId", orderController.refundOrder);

export default router;
