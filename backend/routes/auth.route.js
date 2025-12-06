import express from 'express';
import { 
    signupSuperAdmin,
    createUser,
    checkEmail,
    setPassword,
    login,
    logout,
    getAllUsers,
    getAuthUser
} from '../controllers/auth.controller.js';
import { protectRoute } from '../middleware/protectRoute.js'; 

const router = express.Router();

router.post('/signup/super-admin', signupSuperAdmin);

router.post("/check-email", checkEmail);
router.post("/set-password", setPassword);
router.post("/login", login);
router.post('/logout', logout);

// Protected routes - require authentication
router.post('/users', protectRoute, createUser);
router.get('/users', protectRoute, getAllUsers);
router.get('/me', protectRoute, getAuthUser);

export default router;