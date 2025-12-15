import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();

const roleHierarchy = {
    'SUPER_ADMIN': 4,
    'BUSINESS_ADMIN': 3,
    'MANAGER': 2,
    'WORKER': 1
};

// BUSINESS_ADMIN creates and becomes the owner (owner field stores their ID as string)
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

        const business = await prisma.business.create({
            data: {
                name: businessName,
                country,
                address,
                email: businessEmail,
                phoneNumber,
                owner: req.user.id 
            }
        });

        // Update user's businessId to link them to this business
        await prisma.user.update({
            where: { id: req.user.id },
            data: { businessId: business.id }
        });

        const ownerDetails = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true
            }
        });

        res.status(201).json({
            message: "Business created successfully",
            business: {
                ...business,
                ownerDetails
            }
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
                orderBy: {
                    name: 'asc'
                }
            });

            const businessesWithOwners = await Promise.all(
                businesses.map(async (business) => {
                    const owner = await prisma.user.findUnique({
                        where: { id: business.owner },
                        select: {
                            id: true,
                            name: true,
                            surname: true,
                            email: true
                        }
                    });
                    
                    // Calculate employee count excluding the owner
                    const employeeCount = await prisma.user.count({
                        where: {
                            businessId: business.id,
                            NOT: {
                                id: business.owner
                            }
                        }
                    });
                    
                    return {
                        ...business,
                        owner: owner || null,
                        _count: {
                            users: employeeCount
                        }
                    };
                })
            );

            businesses = businessesWithOwners;

        } else if (req.user.role === 'BUSINESS_ADMIN') {
            // Business admins can only see businesses they own
            businesses = await prisma.business.findMany({
                where: {
                    owner: req.user.id
                },
                orderBy: {
                    name: 'asc'
                }
            });

            const businessesWithOwners = await Promise.all(
                businesses.map(async (business) => {
                    const employeeCount = await prisma.user.count({
                        where: {
                            businessId: business.id,
                            NOT: {
                                id: business.owner
                            }
                        }
                    });
                    
                    return {
                        ...business,
                        owner: {
                            id: req.user.id,
                            name: req.user.name,
                            surname: req.user.surname,
                            email: req.user.email
                        },
                        _count: {
                            users: employeeCount
                        }
                    };
                })
            );

            businesses = businessesWithOwners;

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
            whereClause.owner = req.user.id;
        } else if (req.user.role !== 'SUPER_ADMIN') {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const business = await prisma.business.findFirst({
            where: whereClause,
            include: {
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
        const owner = await prisma.user.findUnique({
            where: { id: business.owner },
            select: {
                id: true,
                name: true,
                surname: true,
                email: true,
                role: true
            }
        });

        res.status(200).json({ 
            business: {
                ...business,
                owner
            }
        });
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
            whereClause.owner = req.user.id;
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
            whereClause.owner = req.user.id; 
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
        const business = await prisma.business.findUnique({
            where: { id },
            select: { id: true, owner: true }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && business.owner === req.user.id);

        if (!hasAccess) {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        // Get users assigned to this business, excluding the owner
        const users = await prisma.user.findMany({
            where: {
                businessId: id,
                NOT: { id: business.owner }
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
                businessId: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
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
        const { id } = req.params;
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

        // Can't transfer to yourself (current owner)
        if (newOwnerId === business.owner) {
            return res.status(400).json({ error: "Business is already owned by this user" });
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

        const oldOwnerId = business.owner;

        // Update the business owner field
        const updatedBusiness = await prisma.business.update({
            where: { id },
            data: {
                owner: newOwnerId
            }
        });

        // Remove old owner's businessId (break the bond)
        await prisma.user.update({
            where: { id: oldOwnerId },
            data: { businessId: null }
        });

        // Set new owner's businessId (create the bond)
        await prisma.user.update({
            where: { id: newOwnerId },
            data: { businessId: id }
        });

        const ownerDetails = await prisma.user.findUnique({
            where: { id: newOwnerId },
            select: {
                id: true,
                name: true,
                surname: true,
                email: true
            }
        });

        res.status(200).json({
            message: "Business ownership transferred successfully",
            business: {
                ...updatedBusiness,
                owner: ownerDetails
            }
        });

    } catch (error) {
        console.log("Error in transferBusinessOwnership controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getBusinessPlaces = async (req, res) => {
    try {
        const { businessId } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const business = await prisma.business.findUnique({
            where: { id: businessId }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && business.owner === req.user.id) ||
            req.user.businessId === businessId;

        if (!hasAccess) {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const places = await prisma.place.findMany({
            where: { businessId },
            orderBy: { placeName: "asc" },
        });

        res.json({ places });
    } catch (error) {
        console.error("Error in getBusinessPlaces controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getStaffMonthlyTips = async (req, res) => {
    try {
        const { id: businessId } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        
        const business = await prisma.business.findUnique({
            where: { id: businessId },
            select: { id: true, owner: true }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found" });
        }
        
        const hasAccess =
            req.user.role === "SUPER_ADMIN" ||
            (req.user.role === "BUSINESS_ADMIN" && business.owner === req.user.id) ||
            (req.user.role === "MANAGER" && req.user.businessId === businessId);

        if (!hasAccess) {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }
        
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        
        const workers = await prisma.user.findMany({
            where: {
                businessId,
                role: "WORKER"
            },
            select: {
                id: true,
                name: true,
                surname: true,
                email: true,
                salary: true
            }
        });
        
        const tipsAgg = await prisma.orderPayment.groupBy({
            by: ["orderId"],
            where: {
                tip: { not: null },
                dateTime: {
                    gte: startOfMonth,
                    lt: startOfNextMonth
                },
                order: {
                    businessId
                }
            },
            _sum: {
                tip: true
            }
        });
        
        const tipsByOrder = new Map(
            tipsAgg.map(t => [t.orderId, Number(t._sum.tip)])
        );
        
        const orders = await prisma.order.findMany({
            where: {
                businessId,
                dateTime: {
                    gte: startOfMonth,
                    lt: startOfNextMonth
                }
            },
            select: {
                id: true,
                userId: true
            }
        });
        
        const tipsByUser = {};
        for (const order of orders) {
            const tip = tipsByOrder.get(order.id);
            if (!tip) continue;

            tipsByUser[order.userId] =
                (tipsByUser[order.userId] || 0) + tip;
        }
        
        const result = workers.map(worker => ({
            id: worker.id,
            name: worker.name,
            surname: worker.surname,
            email: worker.email,
            salary: worker.salary,
            monthlyTips: tipsByUser[worker.id] || 0
        }));

        res.status(200).json({
            staff: result
        });

    } catch (error) {
        console.log("Error in getStaffMonthlyTips controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};