import { PrismaClient } from '../prisma/generated/index.js';
import { logInfo, logError, logWarn } from "../lib/logger.js";

const prisma = new PrismaClient();

export const getTaxes = async (req, res) => {
    try {
        if (!req.user) {
            logWarn('Unauthorized getTaxes attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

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
            const businessId = req.user.businessId;

            if (!businessId) {
                logWarn('getTaxes failed - user has no business', {
                    userId: req.user.id,
                    email: req.user.email,
                    userRole: req.user.role
                });
                return res.status(400).json({ error: "User is not assigned to any business" });
            }

            taxes = await prisma.taxRate.findMany({
                where: {
                    businessId: businessId
                }
            });
        }

        logInfo('Taxes retrieved successfully', {
            userId: req.user.id,
            email: req.user.email,
            userRole: req.user.role,
            taxCount: taxes.length
        });
        
        res.status(200).json({ taxes });
    } catch (error) {
        logError('Error in getTaxes controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            userRole: req.user?.role
        });
        res.status(500).json({ error: "Internal server error" });
    }
};


export const getTaxById = async (req, res) => {
    try {
        const { taxId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized getTaxById attempt', {
                taxId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax) {
            logWarn('Tax not found', {
                userId: req.user.id,
                email: req.user.email,
                taxId
            });
            return res.status(404).json({ error: "Tax not found" });
        }

        logInfo('Tax retrieved successfully', {
            userId: req.user.id,
            email: req.user.email,
            taxId,
            taxTitle: tax.title
        });

        res.status(200).json({ tax });
    } catch (error) {
        logError('Error in getTaxById controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            taxId: req.params?.taxId
        });

        res.status(500).json({ error: "Internal server error" });
    }
};

export const createTax = async (req, res) => {
    try {
        const { title, value, effectiveFrom, effectiveTo, country, region, businessId } = req.body;

        if (!req.user) {
            logWarn('Unauthorized createTax attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const textPattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!title?.trim() || !textPattern.test(title)) {
            logWarn('Tax creation failed - invalid title', {
                userId: req.user.id,
                email: req.user.email,
                title
            });
            return res.status(400).json({ error: "Invalid tax title" });
        }

        if (!country?.trim() || !textPattern.test(country)) {
            logWarn('Tax creation failed - invalid country', {
                userId: req.user.id,
                email: req.user.email,
                country
            });
            return res.status(400).json({ error: "Invalid tax country" });
        }

        if(region !== null && region !== "") {
            if (!region?.trim() || !textPattern.test(region)) {
                logWarn('Tax creation failed - invalid region', {
                    userId: req.user.id,
                    email: req.user.email,
                    region
                });
                return res.status(400).json({ error: "Invalid tax region" });
            }
        }

        if (!value || isNaN(value) || parseInt(value) <= 0) {
            logWarn('Tax creation failed - invalid value', {
                userId: req.user.id,
                email: req.user.email,
                value
            });
            return res.status(400).json({ error: "Invalid tax value" });
        }

        if (!effectiveFrom) {
            logWarn('Tax creation failed - missing effective from date', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "Start date is required" });
        }

        if (isNaN(Date.parse(effectiveFrom))) {
            logWarn('Tax creation failed - invalid effective from date format', {
                userId: req.user.id,
                email: req.user.email,
                effectiveFrom
            });
            return res.status(400).json({ error: "Invalid date format for Start date" });
        }

        if(effectiveTo) {
            if (isNaN(Date.parse(effectiveTo))) {
                logWarn('Tax creation failed - invalid effective to date format', {
                    userId: req.user.id,
                    email: req.user.email,
                    effectiveTo
                });
                return res.status(400).json({ error: "Invalid date format for End date" });
            }
        }

        // Use businessId from request body if provided, otherwise fall back to user's businessId
        const targetBusinessId = businessId || req.user.businessId;

        if (!targetBusinessId) {
            logWarn('Tax creation failed - no business context', {
                userId: req.user.id,
                email: req.user.email,
                userRole: req.user.role
            });
            return res.status(400).json({ error: "Business ID is required" });
        }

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
            logWarn('Forbidden createTax attempt - insufficient permissions', {
                userId: req.user.id,
                email: req.user.email,
                userRole: req.user.role,
                targetBusinessId,
                userBusinessId: req.user.businessId
            });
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

        logInfo('Tax created successfully', {
            userId: req.user.id,
            email: req.user.email,
            userRole: req.user.role,
            taxId: createdTax.id,
            taxTitle: createdTax.title,
            taxValue: createdTax.value,
            businessId: targetBusinessId,
            country: createdTax.country,
            region: createdTax.region
        });

        res.status(201).json({ tax: createdTax });

    } catch (error) {
        logError('Error in createTax controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            userRole: req.user?.role,
            targetBusinessId: req.body?.businessId || req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateTax = async (req, res) => {
    try {
        const { taxId } = req.params;
        const { title, value, effectiveFrom, effectiveTo, country, region } = req.body;

        if (!req.user) {
            logWarn('Unauthorized updateTax attempt', {
                taxId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax){
            logWarn('Tax not found for update', {
                userId: req.user.id,
                email: req.user.email,
                taxId
            });
            return res.status(404).json({ error: "Tax not found" });
        }

        
        const taxInUse = await prisma.product.findFirst({
            where: { taxRateId: taxId },
            select: { id: true }
        });

        // If tax is in use and trying to change effectiveFrom date, prevent it
        if (taxInUse && effectiveFrom) {
            const existingDate = new Date(tax.effectiveFrom).toISOString().split('T')[0];
            const newDate = new Date(effectiveFrom).toISOString().split('T')[0];
            
            if (existingDate !== newDate) {
                logWarn('Tax update blocked - cannot change effective date while in use', {
                    userId: req.user.id,
                    email: req.user.email,
                    taxId,
                    taxTitle: tax.title,
                    existingDate,
                    newDate,
                    inUseByProduct: taxInUse.id
                });
                return res.status(409).json({ 
                    error: "Cannot change start date for tax in use by products" 
                });
            }
        }

        const textPattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!title?.trim() || !textPattern.test(title)) {
            logWarn('Tax update failed - invalid title', {
                userId: req.user.id,
                email: req.user.email,
                taxId,
                title
            });
            return res.status(400).json({ error: "Invalid tax title" });
        }

        if (!country?.trim() || !textPattern.test(country)) {
            logWarn('Tax update failed - invalid country', {
                userId: req.user.id,
                email: req.user.email,
                taxId,
                country
            });
            return res.status(400).json({ error: "Invalid tax country" });
        }

        if(region !== null && region !== "") {
            if (!region?.trim() || !textPattern.test(region)) {
                logWarn('Tax update failed - invalid region', {
                    userId: req.user.id,
                    email: req.user.email,
                    taxId,
                    region
                });
                return res.status(400).json({ error: "Invalid tax region" });
            }
        }

        if (!value || isNaN(value) || parseInt(value) <= 0) {
            logWarn('Tax update failed - invalid value', {
                userId: req.user.id,
                email: req.user.email,
                taxId,
                value
            });

            return res.status(400).json({ error: "Invalid tax value" });
        }

        if (!effectiveFrom) {
            logWarn('Tax update failed - missing effective from date', {
                userId: req.user.id,
                email: req.user.email,
                taxId
            });

            return res.status(400).json({ error: "Start date is required" });
        }

        if (isNaN(Date.parse(effectiveFrom))) {
            logWarn('Tax update failed - invalid effective from date format', {
                userId: req.user.id,
                email: req.user.email,
                taxId,
                effectiveFrom
            });
            return res.status(400).json({ error: "Invalid date format for Start date" });
        }

        if(effectiveTo) {
            if (isNaN(Date.parse(effectiveTo))) {
                logWarn('Tax update failed - invalid effective to date format', {
                    userId: req.user.id,
                    email: req.user.email,
                    taxId,
                    effectiveTo
                });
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

        logInfo('Tax updated successfully', {
            userId: req.user.id,
            email: req.user.email,
            taxId: updatedTax.id,
            taxTitle: updatedTax.title,
            taxValue: updatedTax.value,
            businessId: updatedTax.businessId,
            inUse: !!taxInUse
        });

        res.status(200).json({ tax: updatedTax });

    } catch (error) {
        logError('Error in updateTax controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            taxId: req.params?.taxId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteTax = async (req, res) => {
    try {
        const { taxId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized deleteTax attempt', {
                taxId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const tax = await prisma.taxRate.findUnique({
            where: { id: taxId }
        });

        if (!tax) {
            logWarn('Tax not found for deletion', {
                userId: req.user.id,
                email: req.user.email,
                taxId
            });
            return res.status(404).json({ error: "Tax not found" });
        }

        const taxInUse = await prisma.product.findFirst({
            where: { taxRateId: taxId },
            select: { id: true }
        });

        if(taxInUse) {
            logWarn('Tax deletion blocked - in use by products', {
                userId: req.user.id,
                email: req.user.email,
                taxId,
                taxTitle: tax.title,
                inUseByProduct: taxInUse.id
            });

            return res.status(409).json({ error: "Tax cannot be deleted (in use)" });
        }

        await prisma.$transaction(async (tx) => {
            await tx.taxRate.delete({
                where: { id: taxId }
            });
        });

        logInfo('Tax deleted successfully', {
            userId: req.user.id,
            email: req.user.email,
            taxId,
            taxTitle: tax.title,
            taxValue: tax.value,
            businessId: tax.businessId
        });

        res.status(200).json({ message: "Tax deleted successfully" });
    } catch (error) {
        logError('Error in deleteTax controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            taxId: req.params?.taxId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};