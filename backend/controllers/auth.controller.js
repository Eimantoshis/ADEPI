import prisma from "../db.js";
import bcrypt from 'bcryptjs';
import { generateTokenAndSetCookie } from "../lib/utils/generateToken.js";
import { logInfo, logError, logWarn } from "../lib/logger.js";

const roleHierarchy = {
    'SUPER_ADMIN': 4,
    'BUSINESS_ADMIN': 3,
    'MANAGER': 2,
    'WORKER': 1
};

const canManageRole = (userRole, targetRole) => {
    return roleHierarchy[userRole] > roleHierarchy[targetRole];
};

// Helper function to format user response based on role
const formatUserResponse = async (user) => {
    if (user.role === 'BUSINESS_ADMIN') {
        const ownedBusinesses = await prisma.business.findMany({
            where: { owner: user.id },
            select: {
                id: true,
                name: true,
                email: true
            }
        });

        const { business, businessId, password, ...rest } = user;
        return {
            ...rest,
            ownedBusinesses
        };
    } else {
        const { business, businessId, password, ...rest } = user;
        return {
            ...rest,
            employerBusiness: business
        };
    }
};

export const signupSuperAdmin = async (req, res) => {
    try {
        const { email, name, surname, password, supAdminKey } = req.body;

        if (!supAdminKey || supAdminKey !== process.env.SUP_ADMIN_KEY) {
            return res.status(403).json({ error: "Invalid super admin key" });
        }

        if (!email || !name || !surname || !password) {
            logWarn('Failed super admin signup attempt', { email });
            return res.status(400).json({ error: "All fields are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        const existingUser = await prisma.user.findFirst({ 
            where: { email } 
        });
        if (existingUser) {
            logWarn('Super admin signup attempt with existing email', { email });
            return res.status(400).json({ error: "Email already exists" });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const superAdmin = await prisma.user.create({
            data: {
                email,
                name,
                surname,
                password: hashedPassword,
                role: 'SUPER_ADMIN',
                employmentStatus: 'ACTIVE',
                firstLogin: false,
                salary: null
            }
        });

        generateTokenAndSetCookie(superAdmin.id, res);

        logInfo('Super Admin created successfully', { 
            userId: superAdmin.id, 
            email: superAdmin.email 
        });

        res.status(201).json({
            message: "Super Admin created successfully",
            user: {
                id: superAdmin.id,
                email: superAdmin.email,
                name: superAdmin.name,
                surname: superAdmin.surname,
                role: superAdmin.role,
                firstLogin: superAdmin.firstLogin
            }
        });

    } catch (error) {
        logError("Error in signupSuperAdmin controller", error, { 
            email: req.body?.email 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createUser = async (req, res) => {
    try {
        const { email, name, surname, salary, role, businessId } = req.body;

        if (!req.user) {
            logWarn('Unauthorized createUser attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!canManageRole(req.user.role, role)) {
            logWarn('Unauthorized user creation attempt', { 
                creatorRole: req.user.role, 
                targetRole: role,
                creatorId: req.user.id
            });

            return res.status(403).json({ error: `Forbidden: You can only create users with roles lower than ${req.user.role}` });
        }

        if (!email || !name || !surname || !role) {
            return res.status(400).json({ error: "Email, name, surname, and role are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        const existingUser = await prisma.user.findFirst({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: "Email already exists" });
        }

        const validRoles = ["SUPER_ADMIN", "BUSINESS_ADMIN", "MANAGER", "WORKER"];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        const userData = {
            email,
            name,
            surname,
            password: "", 
            role,
            employmentStatus: "ACTIVE",
            firstLogin: true,
            salary: salary ? parseFloat(salary) : null,
            businessId: (role === 'MANAGER' || role === 'WORKER') && businessId ? businessId : null
        };

        const newUser = await prisma.user.create({
            data: userData,
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                salary: true,
                firstLogin: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        const formattedUser = await formatUserResponse(newUser);

        logInfo('User created successfully', { 
            userId: newUser.id, 
            email: newUser.email,
            role: newUser.role,
            createdBy: req.user.id
        });


        res.status(201).json({
            message: "User created successfully",
            user: formattedUser
        });

    } catch (error) {
        logError("Error in createUser controller", error, { 
            creatorId: req.user?.id,
            targetEmail: req.body?.email 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        if (!req.user) {
            logWarn('Unauthorized getAllUsers attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const currentUserLevel = roleHierarchy[req.user.role];
        let users;

        if (req.user.role === 'SUPER_ADMIN') {
            users = await prisma.user.findMany({
                where: {
                    role: {
                        in: Object.keys(roleHierarchy).filter(
                            role => roleHierarchy[role] < currentUserLevel
                        )
                    }
                },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    surname: true,
                    role: true,
                    salary: true,
                    firstLogin: true,
                    business: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                },
            });

            const usersFormatted = await Promise.all(
                users.map(user => formatUserResponse(user))
            );

            users = usersFormatted;

        } else if (req.user.role === 'BUSINESS_ADMIN') {
            const ownedBusinesses = await prisma.business.findMany({
                where: { owner: req.user.id },
                select: { id: true }
            });

            const businessIds = ownedBusinesses.map(b => b.id);

            users = await prisma.user.findMany({
                where: {
                    businessId: { in: businessIds },
                    role: { in: ['MANAGER', 'WORKER'] }
                },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    surname: true,
                    role: true,
                    salary: true,
                    firstLogin: true,
                    business: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                }
            });

            users = await Promise.all(
                users.map(user => formatUserResponse(user))
            );
        } else {
            logWarn('Unauthorized getAllUsers attempt', { 
                userId: req.user.id,
                role: req.user.role
            });
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const sortedUsers = users.sort((a, b) => 
            roleHierarchy[b.role] - roleHierarchy[a.role]
        );

        logInfo('Users retrieved successfully', { 
            requesterId: req.user.id,
            userCount: sortedUsers.length
        });

        res.status(200).json({ users: sortedUsers });
    } catch (error) {
        logError("Error in getAllUsers controller", error, { 
            requesterId: req.user?.id 
        });
        

        res.status(500).json({ error: "Internal server error" });
    }
};

export const checkEmail = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        const user = await prisma.user.findFirst({
            where: { email },
        });

        if (!user) {
            return res.status(404).json({ error: "No account found with this email" });
        }

        res.status(200).json({
            firstLogin: user.firstLogin,
            email: user.email
        });

    } catch (error) {
        logError("Error in checkEmail controller", error, { 
            email: req.body?.email 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const setPassword = async (req, res) => {
    try {
        const { email, password, confirmPassword } = req.body;

        if (!email || !password || !confirmPassword) {
            return res.status(400).json({ error: "All fields are required" });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({ error: "Passwords do not match" });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }

        const user = await prisma.user.findFirst({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                firstLogin: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!user.firstLogin) {
            logWarn('Attempt to set password for user who already has password', { 
                userId: user.id,
                email 
            });
            return res.status(400).json({ error: "Password already set" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await prisma.user.update({
            where: { id: user.id },
            data: { 
                password: hashedPassword,
                firstLogin: false
            }
        });

        generateTokenAndSetCookie(user.id, res);

        const formattedUser = await formatUserResponse(user);

        logInfo('Password set successfully', { 
            userId: user.id,
            email: user.email
        });

        res.status(200).json({
            message: "Password set successfully",
            user: formattedUser
        });

    } catch (error) {
        logError("Error in setPassword controller", error, { 
            email: req.body?.email 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({ error: "Email and password are required" });
        }

        const user = await prisma.user.findFirst({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                password: true,
                firstLogin: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!user) {
            logWarn('Failed login attempt - user not found', { email });
            return res.status(400).json({ error: "Invalid credentials" });
        }

        if (user.firstLogin) {
            return res.status(400).json({ error: "Please set your password first" });
        }

        if (!user.password) {
            logError("User has no password set", null, { 
                userId: user.id,
                email 
            });
            return res.status(500).json({ error: "Password not set for this user" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        generateTokenAndSetCookie(user.id, res);

        const formattedUser = await formatUserResponse(user);

        logInfo('User logged in successfully', { 
            userId: user.id,
            email: user.email,
            role: user.role
        });

        res.status(200).json(formattedUser);

    } catch (error) {
        logError("Error in login controller", error, { 
            email: req.body?.email 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const logout = async (req, res) => {
    try {
        res.cookie("jwt", "", { maxAge: 0 });

        logInfo('User logged out successfully', { 
            userId: req.user?.id 
        });

        res.status(200).json({ message: "User logged out successfully" });
    } catch (error) {
        logError("Error in logout controller", error);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getAuthUser = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        address: true,
                        country: true
                    }
                }
            }
        });

        const formattedUser = await formatUserResponse(user);
        
        res.status(200).json({ user: formattedUser });
    } catch (error) {
        logError("Error in getAuthUser controller", error, { 
            userId: req.user?.id 
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, surname, salary, role, email } = req.body;

        if (!req.user) {
            logWarn('Unauthorized updateUser attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const userToUpdate = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToUpdate) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!canManageRole(req.user.role, userToUpdate.role)) {
            logWarn('Unauthorized user update attempt', { 
                updaterId: req.user.id,
                updaterRole: req.user.role,
                targetId: id,
                targetRole: userToUpdate.role
            });
            return res.status(403).json({
                error: "Forbidden: You cannot update users with equal or higher roles"
            });
        }

        // Check if changing from BUSINESS_ADMIN who owns businesses
        if (userToUpdate.role === 'BUSINESS_ADMIN' && role && role !== 'BUSINESS_ADMIN') {
            const ownedCount = await prisma.business.count({
                where: { owner: userToUpdate.id }
            });

            if (ownedCount > 0) {
                logWarn('Attempt to demote Business Admin with owned businesses', { 
                    userId: id,
                    ownedBusinessCount: ownedCount
                });
                return res.status(400).json({
                    error: "Cannot change role of a Business Admin who owns businesses. Transfer ownership first."
                });
            }
        }

        // Prevent promoting to BUSINESS_ADMIN if user is assigned to a business
        if (role && role === 'BUSINESS_ADMIN' && userToUpdate.role !== 'BUSINESS_ADMIN') {
            if (userToUpdate.businessId) {
                logWarn('Attempt to promote to Business Admin while assigned to business', { 
                    userId: id,
                    businessId: userToUpdate.businessId
                });

                return res.status(400).json({
                    error: "Cannot promote to Business Admin while user is assigned to a business."
                });
            }
        }

        if (role && role !== userToUpdate.role) {
            if (!canManageRole(req.user.role, role)) {
                return res.status(403).json({
                    error: `Forbidden: You cannot assign the role ${role}`
                });
            }

            const validRoles = ['SUPER_ADMIN', 'BUSINESS_ADMIN', 'MANAGER', 'WORKER'];
            if (!validRoles.includes(role)) {
                return res.status(400).json({ error: "Invalid role" });
            }
        }

        if (email && email !== userToUpdate.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: "Invalid email format" });
            }

            const existingUser = await prisma.user.findFirst({ 
                where: { 
                    email,
                    id: { not: id }
                } 
            });
            
            if (existingUser) {
                return res.status(400).json({ error: "Email already exists" });
            }
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (surname) updateData.surname = surname;
        if (salary !== undefined) updateData.salary = salary ? parseFloat(salary) : null;
        if (role) updateData.role = role;
        if (email && email !== userToUpdate.email) updateData.email = email;

        const updatedUser = await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                role: true,
                salary: true,
                firstLogin: true,
                business: {
                    select: {
                        id: true,
                        name: true,
                        email: true
                    }
                }
            }
        });

        const formattedUser = await formatUserResponse(updatedUser);

        logInfo('User updated successfully', { 
            userId: id,
            updatedBy: req.user.id,
            changes: Object.keys(updateData)
        });

        res.status(200).json({
            message: "User updated successfully",
            user: formattedUser
        });

    } catch (error) {
        logError("Error in updateUser controller", error, { 
            userId: req.params?.id,
            updaterId: req.user?.id
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            logWarn('Unauthorized deleteUser attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (req.user.id === id) {
            logWarn('User attempted to delete own account', { userId: id });
            return res.status(400).json({ error: "You cannot delete your own account" });
        }

        const userToDelete = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToDelete) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!canManageRole(req.user.role, userToDelete.role)) {
            logWarn('Unauthorized user deletion attempt', { 
                deleterId: req.user.id,
                deleterRole: req.user.role,
                targetId: id,
                targetRole: userToDelete.role
            });
            return res.status(403).json({ 
                error: "Forbidden: You cannot delete users with equal or higher roles" 
            });
        }

        await prisma.user.delete({
            where: { id }
        });

        logInfo('User deleted successfully', { 
            deletedUserId: id,
            deletedBy: req.user.id,
            deletedUserEmail: userToDelete.email
        });


        res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        logError("Error in deleteUser controller", error, { 
            userId: req.params?.id,
            deleterId: req.user?.id
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const resetUserPassword = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            logWarn('Unauthorized resetUserPassword attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const userToReset = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToReset) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!canManageRole(req.user.role, userToReset.role)) {
            logWarn('Unauthorized password reset attempt', { 
                resetById: req.user.id,
                resetByRole: req.user.role,
                targetId: id,
                targetRole: userToReset.role
            });

            return res.status(403).json({ 
                error: "Forbidden: You cannot reset passwords for users with equal or higher roles" 
            });
        }

        await prisma.user.update({
            where: { id },
            data: {
                password: "",
                firstLogin: true
            }
        });

        logInfo('User password reset successfully', { 
            userId: id,
            resetBy: req.user.id,
            userEmail: userToReset.email
        });


        res.status(200).json({
            message: "Password reset successfully. User will need to set a new password on next login."
        });

    } catch (error) {
        logError("Error in resetUserPassword controller", error, { 
            userId: req.params?.id,
            resetById: req.user?.id
        });
        res.status(500).json({ error: "Internal server error" });
    }
};