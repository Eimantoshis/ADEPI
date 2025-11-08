import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

// Basic authentication - protects all routes
export const protectRoute = async (req, res, next) => {
    try {
        const token = req.cookies.jwt;
        if (!token) {
            return res.status(401).json({ error: "Unauthorized: No token provided" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded) {
            return res.status(401).json({ error: "Unauthorized: Invalid token" });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                role: true,
                isActive: true,
                createdAt: true,
                lastLoginAt: true
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!user.isActive) {
            return res.status(403).json({ error: "Account is deactivated" });
        }

        req.user = user;
        next();
    } catch (error) {
        console.log("Error in protectRoute middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Super Admin only routes
export const requireSuperAdmin = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized: Authentication required" });
        }

        if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Super Admin access required" });
        }

        next();
    } catch (error) {
        console.log("Error in requireSuperAdmin middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Business Admin only routes
export const requireBusinessAdmin = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized: Authentication required" });
        }

        if (req.user.role !== 'BUSINESS_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Business Admin access required" });
        }

        next();
    } catch (error) {
        console.log("Error in requireBusinessAdmin middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Business Admin or Super Admin (for managing businesses)
export const requireAdminOrSuperAdmin = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized: Authentication required" });
        }

        if (req.user.role !== 'BUSINESS_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Admin access required" });
        }

        next();
    } catch (error) {
        console.log("Error in requireAdminOrSuperAdmin middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Verify user manages specific business (for Business Admins)
export const verifyBusinessAccess = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized: Authentication required" });
        }

        // Super admins have access to all businesses
        if (req.user.role === 'SUPER_ADMIN') {
            return next();
        }

        // Business admins need to be linked to the business
        if (req.user.role === 'BUSINESS_ADMIN') {
            const businessId = parseInt(req.params.businessId || req.body.businessId);
            
            if (!businessId) {
                return res.status(400).json({ error: "Business ID is required" });
            }

            const businessAdmin = await prisma.businessAdmin.findUnique({
                where: {
                    businessId_userId: {
                        businessId: businessId,
                        userId: req.user.id
                    }
                }
            });

            if (!businessAdmin) {
                return res.status(403).json({ error: "You don't have access to this business" });
            }

            req.business = { id: businessId };
            return next();
        }

        // Workers should not access business management routes
        return res.status(403).json({ error: "Insufficient permissions" });

    } catch (error) {
        console.log("Error in verifyBusinessAccess middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Verify worker belongs to specific business
export const verifyWorkerBusinessAccess = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized: Authentication required" });
        }

        // Admins and super admins can access all worker data
        if (req.user.role === 'SUPER_ADMIN' || req.user.role === 'BUSINESS_ADMIN') {
            return next();
        }

        // Workers can only access their own business data
        if (req.user.role === 'WORKER') {
            const businessId = parseInt(req.params.businessId || req.body.businessId);
            
            if (!businessId) {
                return res.status(400).json({ error: "Business ID is required" });
            }

            const workerProfile = await prisma.workerProfile.findUnique({
                where: {
                    businessId_userId: {
                        businessId: businessId,
                        userId: req.user.id
                    },
                    isActive: true
                }
            });

            if (!workerProfile) {
                return res.status(403).json({ error: "You don't have access to this business" });
            }

            req.workerProfile = workerProfile;
            return next();
        }

        return res.status(403).json({ error: "Insufficient permissions" });

    } catch (error) {
        console.log("Error in verifyWorkerBusinessAccess middleware", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};