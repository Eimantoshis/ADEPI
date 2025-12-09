import { PrismaClient } from '../prisma/generated/index.js';
import bcrypt from 'bcryptjs';
import { generateTokenAndSetCookie } from "../lib/utils/generateToken.js";

const prisma = new PrismaClient();


const roleHierarchy = {
    'SUPER_ADMIN': 4,
    'BUSINESS_ADMIN': 3,
    'MANAGER': 2,
    'WORKER': 1
};

const canManageRole = (userRole, targetRole) => {
    return roleHierarchy[userRole] > roleHierarchy[targetRole];
};

export const signupSuperAdmin = async (req, res) => {
    try {
        const { email, name, surname, password, supAdminKey } = req.body;

        // Verify super admin key
        if (!supAdminKey || supAdminKey !== process.env.SUP_ADMIN_KEY) {
            return res.status(403).json({ error: "Invalid super admin key" });
        }

        if (!email || !name || !surname || !password) {
            return res.status(400).json({ error: "All fields are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        // Check if user with this email already exists
        const existingUser = await prisma.user.findFirst({ 
            where: { email } 
        });
        if (existingUser) {
            return res.status(400).json({ error: "Email already exists" });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters long" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const result = await prisma.$transaction(async (tx) => {
            const superAdmin = await tx.user.create({
                data: {
                    email,
                    name,
                    surname,
                    password: hashedPassword,
                    role: 'SUPER_ADMIN',
                    employmentStatus: 'ACTIVE',
                    firstLogin: false, // superadmin has password set, so no first login
                    salary: null
                }
            });

            return { superAdmin };
        });

        generateTokenAndSetCookie(result.superAdmin.id, res);

        res.status(201).json({
            message: "Super Admin created successfully",
            user: {
                id: result.superAdmin.id,
                email: result.superAdmin.email,
                name: result.superAdmin.name,
                surname: result.superAdmin.surname,
                role: result.superAdmin.role,
                firstLogin: result.superAdmin.firstLogin
            }
        });

    } catch (error) {
        console.log("Error in signupSuperAdmin controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createUser = async (req, res) => {
    try {
        const { email, name, surname, salary, role, businessId } = req.body;
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        // User can only create users with LOWER role than themselves
        if (!canManageRole(req.user.role, role)) {
            return res.status(403).json({ 
                error: `Forbidden: You can only create users with roles lower than ${req.user.role}` 
            });
        }

        if (!email || !name || !surname || !role) {
            return res.status(400).json({ error: "Email, name, surname, and role are required" });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: "Invalid email format" });
        }

        const existingUser = await prisma.user.findFirst({ 
            where: { email } 
        });
        if (existingUser) {
            return res.status(400).json({ error: "Email already exists" });
        }

        // Validate role
        const validRoles = ['SUPER_ADMIN', 'BUSINESS_ADMIN', 'MANAGER', 'WORKER'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({ error: "Invalid role" });
        }

        const result = await prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email,
                    name,
                    surname,
                    password: "", // Empty password - user must set on first login
                    role,
                    employmentStatus: 'ACTIVE',
                    firstLogin: true, // User needs to set password on first login
                    salary: salary ? parseFloat(salary) : null,
                    businessId: businessId || null
                }
            });

            return { newUser };
        });

        res.status(201).json({
            message: "User created successfully",
            user: {
                id: result.newUser.id,
                email: result.newUser.email,
                name: result.newUser.name,
                surname: result.newUser.surname,
                role: result.newUser.role,
                businessId: result.newUser.businessId,
                salary: result.newUser.salary,
                firstLogin: result.newUser.firstLogin
            }
        });

    } catch (error) {
        console.log("Error in createUser controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        // Get current user's role hierarchy level
        const currentUserLevel = roleHierarchy[req.user.role];

        // Only allow users to see users with lower roles
        const users = await prisma.user.findMany({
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
                businessId: true,
                salary: true,
                firstLogin: true
            },
            orderBy: {
                role: 'asc' // Sort by role
            }
        });

        res.status(200).json({ users });

    } catch (error) {
        console.log("Error in getAllUsers controller", error.message);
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
        console.log("Error in checkEmail controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// Set password for first login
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
        });

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!user.firstLogin) {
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

        res.status(200).json({
            message: "Password set successfully",
            id: user.id,
            email: user.email,
            name: user.name,
            surname: user.surname,
            role: user.role,
            businessId: user.businessId
        });

    } catch (error) {
        console.log("Error in setPassword controller", error.message);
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
        });

        if (!user) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        if (user.firstLogin) {
            return res.status(400).json({ error: "Please set your password first" });
        }

        if (!user.password) {
            return res.status(500).json({ error: "Password not set for this user" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        generateTokenAndSetCookie(user.id, res);

        res.status(200).json({
            id: user.id,
            email: user.email,
            name: user.name,
            surname: user.surname,
            role: user.role,
            businessId: user.businessId
        });

    } catch (error) {
        console.log("Error in login controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const logout = async (req, res) => {
    try {
        res.cookie("jwt", "", { maxAge: 0 });
        res.status(200).json({ message: "User logged out successfully" });
    } catch (error) {
        console.log("Error in logout controller", error.message);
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
                businessId: true
            }
        });
        
        res.status(200).json({ user });
    } catch (error) {
        console.log("Error in getAuthUser controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, surname, salary, role, email } = req.body;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const userToUpdate = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToUpdate) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if the current user can manage this user's role
        if (!canManageRole(req.user.role, userToUpdate.role)) {
            return res.status(403).json({ 
                error: "Forbidden: You cannot update users with equal or higher roles" 
            });
        }

        // If role is being changed, verify they can manage the new role too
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

        // If email is being changed, validate and check for duplicates
        if (email && email !== userToUpdate.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: "Invalid email format" });
            }

            const existingUser = await prisma.user.findFirst({ 
                where: { 
                    email,
                    id: { not: id } // Exclude current user from duplicate check
                } 
            });
            
            if (existingUser) {
                return res.status(400).json({ error: "Email already exists" });
            }
        }

        // Build update data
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
                businessId: true,
                salary: true,
                firstLogin: true
            }
        });

        res.status(200).json({
            message: "User updated successfully",
            user: updatedUser
        });

    } catch (error) {
        console.log("Error in updateUser controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        // Prevent users from deleting themselves
        if (req.user.id === id) {
            return res.status(400).json({ error: "You cannot delete your own account" });
        }
        const userToDelete = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToDelete) {
            return res.status(404).json({ error: "User not found" });
        }

        // Check if the current user can manage this user's role
        if (!canManageRole(req.user.role, userToDelete.role)) {
            return res.status(403).json({ 
                error: "Forbidden: You cannot delete users with equal or higher roles" 
            });
        }

        await prisma.user.delete({
            where: { id }
        });

        res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        console.log("Error in deleteUser controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const resetUserPassword = async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const userToReset = await prisma.user.findUnique({
            where: { id }
        });

        if (!userToReset) {
            return res.status(404).json({ error: "User not found" });
        }

        if (!canManageRole(req.user.role, userToReset.role)) {
            return res.status(403).json({ 
                error: "Forbidden: You cannot reset passwords for users with equal or higher roles" 
            });
        }

        // Reset password - set to empty and mark as first login
        await prisma.user.update({
            where: { id },
            data: {
                password: "",
                firstLogin: true
            }
        });

        res.status(200).json({
            message: "Password reset successfully. User will need to set a new password on next login."
        });

    } catch (error) {
        console.log("Error in resetUserPassword controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};