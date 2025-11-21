import express from 'express';
import * as authController from '../controllers/auth.controller.js';
import { protectRoute } from '../middleware/protectRoute.js'; 

const router = express.Router();



router.post('/signup/super-admin', authController.signupSuperAdmin);
router.post('/signup/admin', authController.signupAdmin);
router.post('/signup/worker', authController.signupWorker);
router.post('/signup/manager', authController.signupManager);

router.post('/login', authController.login);
router.post('/logout', authController.logout);

router.get('/super-admins', authController.getAllSuperAdmins);
router.get('/admins', authController.getAllAdmins);
router.get('/workers', authController.getAllWorkers);
router.get('/managers', authController.getAllManagers);
router.get('/me', protectRoute, authController.getAuthUser);


export default router;