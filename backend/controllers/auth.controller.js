import { PrismaClient } from '../generated/prisma/index.js';
import bcrypt from 'bcryptjs';
import { generateTokenAndSetCookie } from "../lib/utils/generateToken.js";

const prisma = new PrismaClient();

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
                    permissionLevel: 100, // Highest permission level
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
                permissionLevel: result.superAdmin.permissionLevel,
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
        const { email, name, surname, salary, permissionLevel, businessId } = req.body;

        // Check if requester is authenticated and has permission
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        // User can only create users with LOWER permission level than themselves
        if (req.user.permissionLevel <= permissionLevel) {
            return res.status(403).json({ 
                error: `Forbidden: You can only create users with permission level lower than ${req.user.permissionLevel}` 
            });
        }

        if (!email || !name || !surname || permissionLevel === undefined) {
            return res.status(400).json({ error: "Email, name, surname, and permission level are required" });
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

        if (permissionLevel < 1 || permissionLevel > 100) {
            return res.status(400).json({ error: "Permission level must be between 1 and 100" });
        }


        const result = await prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email,
                    name,
                    surname,
                    password: "", // Empty password - user must set on first login
                    permissionLevel,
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
                permissionLevel: result.newUser.permissionLevel,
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

// export const signupAdmin = async (req, res) => {
//     try {
//         const {email, username, password, firstName, lastName, phone} = req.body;


//         if (!email || !username || !password || !firstName || !lastName || !phone) {
//             return res.status(400).json({ error: "All fields are required" });
//         }

//         const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//         if (!emailRegex.test(email)) {
//             return res.status(400).json({ error: "Invalid email format" });
//         }

//         if (username.length < 3) {
//             return res.status(400).json({ error: "Username must be at least 3 characters long" });
//         }

//         const usernameRegex = /^[a-zA-Z0-9_-]+$/;
//         if (!usernameRegex.test(username)) {
//             return res.status(400).json({ error: "Username can only contain letters, numbers, underscores, and hyphens" });
//         }

//         const existingUser = await prisma.user.findUnique({ where: { username } });
//         if (existingUser) {
//             return res.status(400).json({ error: "Username already exists" });
//         }

//         if (password.length < 6) {
//             return res.status(400).json({ error: "Password must be at least 6 characters long" });
//         }

//         const salt = await bcrypt.genSalt(10);
//         const hashedPassword = await bcrypt.hash(password, salt);

//         const phoneRegex = /^\+[1-9]\d{7,14}$/; 
//         if (!phoneRegex.test(phone)) {
//             return res.status(400).json({ error: "Invalid phone number format. Must start with '+' and contain 8-15 digits." });
//         }

//         const result = await prisma.$transaction(async (tx) => {
//             const admin = await tx.user.create({
//                 data: {
//                     email,
//                     username,
//                     password: hashedPassword,
//                     firstName,
//                     lastName,
//                     phone,
//                     role: 'BUSINESS_ADMIN',
//                 }
//             });


//             return { admin };
//         });

//         generateTokenAndSetCookie(result.admin.id, res);

//         res.status(201).json({
//             message: "Admin created successfully",
//             user: {
//                 email: result.admin.email,
//                 id: result.admin.id,
//                 username: result.admin.username,
//                 firstName: result.admin.firstName,
//                 lastName: result.admin.lastName,
//                 phone: result.admin.phone,
//                 role: result.admin.role
//             }
//         });

//     } catch (error) {
//         console.log("Error in signupAdmin controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };


// export const signupManager = async (req, res) => {
//     try {
//         const {email, username, password, firstName, lastName, phone} = req.body;

//         if (!email || !username || !password || !firstName || !lastName || !phone) {
//             return res.status(400).json({ error: "All fields are required" });
//         }

//         const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//         if (!emailRegex.test(email)) {
//             return res.status(400).json({ error: "Invalid email format" });
//         }


//         if (username.length < 3) {
//             return res.status(400).json({ error: "Username must be at least 3 characters long" });
//         }

//         const usernameRegex = /^[a-zA-Z0-9_-]+$/;
//         if (!usernameRegex.test(username)) {
//             return res.status(400).json({ error: "Username can only contain letters, numbers, underscores, and hyphens" });
//         }

//         const existingUser = await prisma.user.findUnique({ where: { username } });
//         if (existingUser) {
//             return res.status(400).json({ error: "Username already exists" });
//         }

//         if (password.length < 6) {
//             return res.status(400).json({ error: "Password must be at least 6 characters long" });
//         }

//         const salt = await bcrypt.genSalt(10);
//         const hashedPassword = await bcrypt.hash(password, salt);

//         const phoneRegex = /^\+[1-9]\d{7,14}$/; 
//         if (!phoneRegex.test(phone)) {
//             return res.status(400).json({ error: "Invalid phone number format. Must start with '+' and contain 8-15 digits." });
//         }

//         const result = await prisma.$transaction(async (tx) => {
//             const manager = await tx.user.create({
//                 data: {
//                     email,
//                     username,
//                     password: hashedPassword,
//                     firstName,
//                     lastName,
//                     phone,
//                     role: 'MANAGER',
//                 }
//             });


//             return { manager };
//         });

//         generateTokenAndSetCookie(result.manager.id, res);

//         res.status(201).json({
//             message: "Manager created successfully",
//             user: {
//                 email: result.manager.email,
//                 id: result.manager.id,
//                 username: result.manager.username,
//                 firstName: result.manager.firstName,
//                 lastName: result.manager.lastName,
//                 phone: result.manager.phone,
//                 role: result.manager.role
//             }
//         });

//     } catch (error) {
//         console.log("Error in signupManager controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

// export const signupWorker = async (req, res) => {
//     try {
//         const {email, username, password, firstName, lastName, phone} = req.body;


//         if (!email || !username || !password || !firstName || !lastName || !phone) {
//             return res.status(400).json({ error: "All fields are required" });
//         }

//         const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//         if (!emailRegex.test(email)) {
//             return res.status(400).json({ error: "Invalid email format" });
//         }

//         if (username.length < 3) {
//             return res.status(400).json({ error: "Username must be at least 3 characters long" });
//         }

//         const usernameRegex = /^[a-zA-Z0-9_-]+$/;
//         if (!usernameRegex.test(username)) {
//             return res.status(400).json({ error: "Username can only contain letters, numbers, underscores, and hyphens" });
//         }

//         const existingUser = await prisma.user.findUnique({ where: { username } });
//         if (existingUser) {
//             return res.status(400).json({ error: "Username already exists" });
//         }

//         if (password.length < 6) {
//             return res.status(400).json({ error: "Password must be at least 6 characters long" });
//         }

//         const salt = await bcrypt.genSalt(10);
//         const hashedPassword = await bcrypt.hash(password, salt);

//         const phoneRegex = /^\+[1-9]\d{7,14}$/; 
//         if (!phoneRegex.test(phone)) {
//             return res.status(400).json({ error: "Invalid phone number format. Must start with '+' and contain 8-15 digits." });
//         }

//         const result = await prisma.$transaction(async (tx) => {
//             const worker = await tx.user.create({
//                 data: {
//                     email,
//                     username,
//                     password: hashedPassword,
//                     firstName,
//                     lastName,
//                     phone,
//                     role: 'WORKER',
//                 }
//             });


//             return { worker };
//         });

//         generateTokenAndSetCookie(result.worker.id, res);

//         res.status(201).json({
//             message: "Worker created successfully",
//             user: {
//                 email: result.worker.email,
//                 id: result.worker.id,
//                 username: result.worker.username,
//                 firstName: result.worker.firstName,
//                 lastName: result.worker.lastName,
//                 phone: result.worker.phone,
//                 role: result.worker.role
//             }
//         });

//     } catch (error) {
//         console.log("Error in signupWorker controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

// export const getAllSuperAdmins = async (req, res) => {
//     try {
//         const superAdmins = await prisma.user.findMany({
//             where: { role: 'SUPER_ADMIN' },
//             select: {
//                 id: true,
//                 email: true,
//                 username: true,
//                 firstName: true,
//                 lastName: true,
//                 phone: true,
//                 createdAt: true,
//                 lastLoginAt: true
//             }
//         });

//         res.status(200).json({ superAdmins });

//     } catch (error) {
//         console.log("Error in getAllSuperAdmins controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

// export const getAllManagers = async (req, res) => {
    
//     try {
//         const managers = await prisma.user.findMany({
//             where: { role: 'MANAGER' },
//             select: {
//                 id: true,
//                 email: true,
//                 username: true,
//                 firstName: true,
//                 lastName: true,
//                 phone: true,
//                 createdAt: true,
//                 lastLoginAt: true
//             }
//         });

//         res.status(200).json({ managers});

//     } catch (error) {
//         console.log("Error in getAllManagers controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

// export const getAllAdmins = async (req, res) => {
//     try {
//         const admins = await prisma.user.findMany({
//             where: { role: 'BUSINESS_ADMIN' },
//             select: {
//                 id: true,
//                 email: true,
//                 username: true,
//                 firstName: true,
//                 lastName: true,
//                 phone: true,
//                 createdAt: true,
//                 lastLoginAt: true
//             }
//         });

//         res.status(200).json({ admins});

//     } catch (error) {
//         console.log("Error in getAllAdmins controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

// export const getAllWorkers = async (req, res) => {
    
//     try {
//         const workers = await prisma.user.findMany({
//             where: { role: 'WORKER' },
//             select: {
//                 id: true,
//                 email: true,
//                 username: true,
//                 firstName: true,
//                 lastName: true,
//                 phone: true,
//                 createdAt: true,
//                 lastLoginAt: true
//             }
//         });

//         res.status(200).json({ workers});

//     } catch (error) {
//         console.log("Error in getAllWorkers controller", error.message);
//         res.status(500).json({ error: "Internal server error" });
//     }
// };

export const getAllUsers = async (req, res) => {
    try {
        // Check if requester is authenticated
        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        // Only allow users to see users with lower permission levels
        const users = await prisma.user.findMany({
            where: {
                permissionLevel: {
                    lt: req.user.permissionLevel // less than current user's level
                }
            },
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                permissionLevel: true,
                businessId: true,
                salary: true,
                firstLogin: true
            },
            orderBy: {
                permissionLevel: 'desc' // Highest permission first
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
            permissionLevel: user.permissionLevel,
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
            permissionLevel: user.permissionLevel,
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
            where : {id: req.user.id},
            select: {
                id: true,
                email: true,
                name: true,
                surname: true,
                permissionLevel: true,
                businessId: true
            }

        })
        
        res.status(200).json({ user });
    } catch (error) {
        console.log("Error in getAuthUser controller", error.message);
        res.status(500).json({ error: "Internal server error" });
        
    }
};