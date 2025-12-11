import express from 'express';
import { 
    signupSuperAdmin,
    createUser,
    checkEmail,
    setPassword,
    login,
    logout,
    getAllUsers,
    getAuthUser,
    updateUser,
    deleteUser,
    resetUserPassword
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

router.put('/users/:id', protectRoute, updateUser);
router.delete('/users/:id', protectRoute, deleteUser);
router.post('/users/:id/reset-password', protectRoute, resetUserPassword);

export default router;