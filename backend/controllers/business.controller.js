import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();

const roleHierarchy = {
    'SUPER_ADMIN': 4,
    'BUSINESS_ADMIN': 3,
    'MANAGER': 2,
    'WORKER': 1
};

// BUSINESS_ADMIN creates and becomes the owner
export const createBusiness = async (req, res) => {
    try {
        const { 
            businessName, 
            country, 
            address, 
            businessEmail, 
            phoneNumber
        } = req.body;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        if (req.user.role !== 'BUSINESS_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Only business admins can create businesses" });
        }

        if (!businessName || !country || !address || !businessEmail || !phoneNumber) {
            return res.status(400).json({ error: "All business fields are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(businessEmail)) {
            return res.status(400).json({ error: "Invalid business email format" });
        }

        const existingBusiness = await prisma.business.findUnique({
            where: { email: businessEmail }
        });
        if (existingBusiness) {
            return res.status(400).json({ error: "Business email already exists" });
        }

        // Create the business with the current user as owner
        const business = await prisma.business.create({
            data: {
                name: businessName,
                country,
                address,
                email: businessEmail,
                phoneNumber,
                ownerId: req.user.id
            },
            include: {
                owner: {
                    select: {
                        id: true,
                        email: true,
                        name: true,
                        surname: true,
                        role: true
                    }
                }
            }
        });

        res.status(201).json({
            message: "Business created successfully",
            business
        });

    } catch (error) {
        console.log("Error in createBusiness controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getAllBusinesses = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        let businesses;

        if (req.user.role === 'SUPER_ADMIN') {
            // Super admins can see all businesses
            businesses = await prisma.business.findMany({
                include: {
                    owner: {
                        select: {
                            id: true,
                            name: true,
                            surname: true,
                            email: true
                        }
                    },
                    _count: {
                        select: {
                            users: true
                        }
                    }
                },
                orderBy: {
                    name: 'asc'
                }
            });
        } else if (req.user.role === 'BUSINESS_ADMIN') {
            // Business admins can only see businesses they own
            businesses = await prisma.business.findMany({
                where: {
                    ownerId: req.user.id
                },
                include: {
                    owner: {
                        select: {
                            id: true,
                            name: true,
                            surname: true,
                            email: true
                        }
                    },
                    _count: {
                        select: {
                            users: true
                        }
                    }
                },
                orderBy: {
                    name: 'asc'
                }
            });
        } else {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        res.status(200).json({ businesses });
    } catch (error) {
        console.log("Error in getAllBusinesses controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getBusinessById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const whereClause = { id };
        
        // Business admins can only view businesses they own
        if (req.user.role === 'BUSINESS_ADMIN') {
            whereClause.ownerId = req.user.id;
        } else if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const business = await prisma.business.findFirst({
            where: whereClause,
            include: {
                owner: {
                    select: {
                        id: true,
                        name: true,
                        surname: true,
                        email: true,
                        role: true
                    }
                },
                users: {
                    select: {
                        id: true,
                        name: true,
                        surname: true,
                        email: true,
                        role: true,
                        salary: true,
                        employmentStatus: true
                    }
                }
            }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found or access denied" });
        }

        res.status(200).json({ business });
    } catch (error) {
        console.log("Error in getBusinessById controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateBusiness = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, country, address, email, phoneNumber } = req.body;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const whereClause = { id };
        
        // Business admins can only update businesses they own
        if (req.user.role === 'BUSINESS_ADMIN') {
            whereClause.ownerId = req.user.id;
        } else if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const business = await prisma.business.findFirst({
            where: whereClause
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found or access denied" });
        }

        // If email is being changed, validate and check for duplicates
        if (email && email !== business.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: "Invalid email format" });
            }

            const existingBusiness = await prisma.business.findFirst({
                where: {
                    email,
                    id: { not: id }
                }
            });

            if (existingBusiness) {
                return res.status(400).json({ error: "Email already exists" });
            }
        }

        // Build update data
        const updateData = {};
        if (name) updateData.name = name;
        if (country) updateData.country = country;
        if (address) updateData.address = address;
        if (email && email !== business.email) updateData.email = email;
        if (phoneNumber) updateData.phoneNumber = phoneNumber;

        const updatedBusiness = await prisma.business.update({
            where: { id },
            data: updateData
        });

        res.status(200).json({
            message: "Business updated successfully",
            business: updatedBusiness
        });

    } catch (error) {
        console.log("Error in updateBusiness controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteBusiness = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const whereClause = { id };
        
        // Business admins can only delete businesses they own
        if (req.user.role === 'BUSINESS_ADMIN') {
            whereClause.ownerId = req.user.id;
        } else if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const business = await prisma.business.findFirst({
            where: whereClause,
            include: {
                _count: {
                    select: {
                        users: true,
                        products: true,
                        orders: true,
                        reservations: true
                    }
                }
            }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found or access denied" });
        }

        // Check if business has any data
        const hasData = business._count.users > 0 || 
                       business._count.products > 0 || 
                       business._count.orders > 0 || 
                       business._count.reservations > 0;

        if (hasData) {
            return res.status(400).json({ 
                error: "Cannot delete business with existing users, products, orders, or reservations. Please remove all associated data first." 
            });
        }

        await prisma.business.delete({
            where: { id }
        });

        res.status(200).json({
            message: "Business deleted successfully"
        });

    } catch (error) {
        console.log("Error in deleteBusiness controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getBusinessUsers = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (req.user.role === 'BUSINESS_ADMIN') {
            const business = await prisma.business.findFirst({
                where: {
                    id,
                    ownerId: req.user.id
                }
            });

            if (!business) {
                return res.status(403).json({ error: "Forbidden: You don't own this business" });
            }
        } else if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const users = await prisma.user.findMany({
            where: {
                employerBusinessId: id
            },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                salary: true,
                employmentStatus: true,
                firstLogin: true,
                employerBusinessId: true,
                employerBusiness: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                },
                ownedBusinesses: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            },
            orderBy: {
                role: 'desc'
            }
        });

        const sortedUsers = users.sort((a, b) => 
            roleHierarchy[b.role] - roleHierarchy[a.role]
        );

        res.status(200).json({ users: sortedUsers });
    } catch (error) {
        console.log("Error in getBusinessUsers controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};


export const transferBusinessOwnership = async (req, res) => {
    try {
        const { id } = req.params; // businessId from URL params
        const { newOwnerId } = req.body;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!newOwnerId) {
            return res.status(400).json({ error: "New owner ID is required" });
        }

        const business = await prisma.business.findUnique({
            where: { id }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found" });
        }

        // Only super admin can transfer
        if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Only super admins can transfer ownership" });
        }

        // Verify new owner exists and has BUSINESS_ADMIN role
        const newOwner = await prisma.user.findUnique({
            where: { id: newOwnerId }
        });

        if (!newOwner) {
            return res.status(404).json({ error: "New owner user not found" });
        }

        if (newOwner.role !== 'BUSINESS_ADMIN') {
            return res.status(400).json({ error: "New owner must have BUSINESS_ADMIN role" });
        }

        if (newOwner.employerBusinessId) {
            return res.status(400).json({ 
                error: "Cannot transfer ownership to a user who is currently assigned to a business as an employee" 
            });
        }

        const updatedBusiness = await prisma.business.update({
            where: { id },
            data: {
                ownerId: newOwnerId
            },
            include: {
                owner: {
                    select: {
                        id: true,
                        name: true,
                        surname: true,
                        email: true
                    }
                }
            }
        });

        res.status(200).json({
            message: "Business ownership transferred successfully",
            business: updatedBusiness
        });

    } catch (error) {
        console.log("Error in transferBusinessOwnership controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};