import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();

export const getTaxes = async (req, res) => {
    try {
        let taxes;
        
        if (req.user.role === 'SUPER_ADMIN') { 
            // Super admins can see all taxes (not really used right now)
            taxes = await prisma.taxRate.findMany();
        } else if (req.user.role === 'BUSINESS_ADMIN') {
            // Business admins see taxes for businesses they own
            taxes = await prisma.taxRate.findMany({
                where: {
                    business: {
                        owner: req.user.id
                    }
                }
            });
        } else {
            // Regular users (MANAGER, WORKER) see taxes for their assigned business
            taxes = await prisma.taxRate.findMany({
                where: {
                    businessId: req.user.businessId
                }
            });
        }
        
        res.status(200).json({ taxes });
    } catch (error) {
        console.log("Error in getTaxes controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};


export const getTaxById = async (req, res) => {
    try {
        const { taxId } = req.params;

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax) {
            return res.status(404).json({ error: "Tax not found" });
        }

        res.status(200).json({ tax });
    } catch (error) {
        console.log("Error in getTaxById controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createTax = async (req, res) => {
    try {
        const { title, value, effectiveFrom, effectiveTo, country, region, businessId } = req.body;

        const textPattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!title?.trim() || !textPattern.test(title)) {
            return res.status(400).json({ error: "Invalid tax title" });
        }

        if (!country?.trim() || !textPattern.test(country)) {
            return res.status(400).json({ error: "Invalid tax country" });
        }

        if(region !== null && region !== "") {
            if (!region?.trim() || !textPattern.test(region)) {
                return res.status(400).json({ error: "Invalid tax region" });
            }
        }

        if (!value || isNaN(value) || parseInt(value) <= 0) {
            return res.status(400).json({ error: "Invalid tax value" });
        }

        if (!effectiveFrom) {
            return res.status(400).json({ error: "Start date is required" });
        }

        if (isNaN(Date.parse(effectiveFrom))) {
            return res.status(400).json({ error: "Invalid date format for Start date" });
        }

        if(effectiveTo) {
            if (isNaN(Date.parse(effectiveTo))) {
                return res.status(400).json({ error: "Invalid date format for End date" });
            }
        }

        // Use businessId from request body if provided, otherwise fall back to user's businessId
        const targetBusinessId = businessId || req.user.businessId;

        let hasAccess = false;
        
        if (req.user.role === 'BUSINESS_ADMIN') {
            const business = await prisma.business.findFirst({
                where: {
                    id: targetBusinessId,
                    owner: req.user.id
                }
            });
            hasAccess = !!business;
        } else if (req.user.role === 'SUPER_ADMIN') {
            // Super admins can create taxes for any business (not really used right now)
            const business = await prisma.business.findUnique({
                where: { id: targetBusinessId }
            });
            hasAccess = !!business;
        } else {
            // For regular users (MANAGER, WORKER), only allow their own business
            hasAccess = targetBusinessId === req.user.businessId;
        }
        
        if (!hasAccess) {
            console.log(`Access denied: User ${req.user.id} (role: ${req.user.role}) tried to create tax for business ${targetBusinessId}`);
            return res.status(403).json({ error: "Access denied to this business" });
        }

        const createdTax = await prisma.$transaction(async (tx) => {
            return await tx.taxRate.create({
                data: {
                    title,
                    value: parseInt(value),
                    effectiveFrom: new Date(effectiveFrom),
                    effectiveTo: effectiveTo !== null ? new Date(effectiveTo) : null,
                    country,
                    region: (region !== null || region !== "") ? region : null,
                    businessId: targetBusinessId
                }
            });
        });

        res.status(201).json({ tax: createdTax });

    } catch (error) {
        console.log("Error in createTax:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateTax = async (req, res) => {
    try {
        const { taxId } = req.params;
        const { title, value, effectiveFrom, effectiveTo, country, region } = req.body;

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax) return res.status(404).json({ error: "Tax not found" });
        
        const taxInUse = await prisma.product.findFirst({
            where: { taxRateId: taxId },
            select: { id: true }
        });

        // If tax is in use and trying to change effectiveFrom date, prevent it
        if (taxInUse && effectiveFrom) {
            const existingDate = new Date(tax.effectiveFrom).toISOString().split('T')[0];
            const newDate = new Date(effectiveFrom).toISOString().split('T')[0];
            
            if (existingDate !== newDate) {
                return res.status(409).json({ 
                    error: "Cannot change start date for tax in use by products" 
                });
            }
        }

        const textPattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!title?.trim() || !textPattern.test(title)) {
            return res.status(400).json({ error: "Invalid tax title" });
        }

        if (!country?.trim() || !textPattern.test(country)) {
            return res.status(400).json({ error: "Invalid tax country" });
        }

        if(region !== null && region !== "") {
            if (!region?.trim() || !textPattern.test(region)) {
                return res.status(400).json({ error: "Invalid tax region" });
            }
        }

        if (!value || isNaN(value) || parseInt(value) <= 0) {
            return res.status(400).json({ error: "Invalid tax value" });
        }

        if (!effectiveFrom) {
            return res.status(400).json({ error: "Start date is required" });
        }

        if (isNaN(Date.parse(effectiveFrom))) {
            return res.status(400).json({ error: "Invalid date format for Start date" });
        }

        if(effectiveTo) {
            if (isNaN(Date.parse(effectiveTo))) {
                return res.status(400).json({ error: "Invalid date format for End date" });
            }
        }

        const updatedTax = await prisma.$transaction(async (tx) => {
            return await tx.taxRate.update({
                where: { id: taxId },
                data: {
                    title: title ?? tax.title,
                    value: value ?? tax.value,
                    effectiveFrom: new Date(effectiveFrom) ?? tax.effectiveFrom,
                    effectiveTo: effectiveTo ? new Date(effectiveTo) : tax.effectiveTo,
                    country: country ?? tax.country,
                    region: region ?? tax.region
                }
            });
        });

        res.status(200).json({ tax: updatedTax });

    } catch (error) {
        console.log("Error in updateTax controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteTax = async (req, res) => {
    try {
        const { taxId } = req.params;

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax) {
            return res.status(404).json({ error: "Tax not found" });
        }

        const taxInUse = await prisma.product.findFirst({
            where: { taxRateId: taxId },
            select: { id: true }
        });

        if(taxInUse) {
            return res.status(409).json({ error: "Tax cannot be deleted (in use)" });
        }

        await prisma.$transaction(async (tx) => {
            await tx.taxRate.delete({
                where: { id: taxId }
            });
        });

        res.status(200).json({ message: "Tax deleted successfully" });
    } catch (error) {
        console.log("Error in deleteTax controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};