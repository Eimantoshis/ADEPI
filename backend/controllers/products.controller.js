import prisma from "../db.js";
import { logInfo, logError, logWarn } from "../lib/logger.js";


export const getProducts = async (req, res) => {
    try {

        if (!req.user) {
            logWarn('Unauthorized getProducts attempt', { ip: req.ip });
            return res.status(401).json({ error: "Unauthorized" });
        }
        
        const products = await prisma.product.findMany({
            where: {
                business: {
                    users: { some: { id: req.user.id } }
                },
                status: { not: "REMOVED" }
            },
            include: {
                tax: true,
                variationGroups: {
                    include: { variations: true }
                }
            }
        });

        const productsWithTax = products.map((p) => {
            const base = Number(p.price);
            const taxPct = Number(p.tax.value);
            return {
                ...p,
                priceWithTax: base * (1 + taxPct / 100),
            };
        });

        logInfo('Products fetched successfully', { 
            userId: req.user.id,
            email: req.user.email,
            productCount: productsWithTax.length 
        });

        res.status(200).json({ products: productsWithTax  });
    } catch (error) {
        logError('Error fetching products', error, { 
            userId: req.user?.id,
            email: req.user?.email,
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProductsByBusiness = async (req, res) => {
    try {
        const { businessId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized getProductsByBusiness attempt', { 
                ip: req.ip,
                businessId 
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!businessId) {
            logWarn('getProductsByBusiness failed - missing businessId', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "Business ID is required" });
        }

        // Verify user has access to this business
        const business = await prisma.business.findFirst({
            where: {
                id: businessId,
                OR: [
                    { users: { some: { id: req.user.id } } }, // User is part of the business
                    { owner: req.user.id } // User owns the business
                ]
            }
        });

        if (!business && req.user.role !== 'SUPER_ADMIN') {
            logWarn('getProductsByBusiness failed - no access to business', {
                userId: req.user.id,
                email: req.user.email,
                businessId
            });
            return res.status(403).json({ error: "Access denied to this business" });
        }

        const products = await prisma.product.findMany({
            where: {
                businessId,
                status: { not: "REMOVED" }
            },
            include: {
                tax: true,
                variationGroups: {
                    include: { variations: true }
                }
            },
            orderBy: {
                name: 'asc'
            }
        });

        const productsWithTax = products.map((p) => {
            const base = Number(p.price);
            const taxPct = Number(p.tax.value);
            return {
                ...p,
                priceWithTax: base * (1 + taxPct / 100),
            };
        });

        logInfo('Products by business fetched successfully', { 
            userId: req.user.id,
            email: req.user.email,
            businessId,
            productCount: productsWithTax.length 
        });

        res.status(200).json({ products: productsWithTax });
    } catch (error) {
        logError('Error in getProductsByBusiness controller', error, { 
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.params?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProductById = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized getProductById attempt', { ip: req.ip });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                variationGroups: {
                    include: { variations: { orderBy: { priceModifier: 'asc' } } }
                }
            }
        });

        if (!product) {
            logWarn('Product not found', {
                userId: req.user.id,
                email: req.user.email,
                productId
            });
            return res.status(404).json({ error: "Product not found" });
        }

        logInfo('Product fetched successfully', { 
            userId: req.user.id,
            email: req.user.email,
            productId,
            productName: product.name
        });

        res.status(200).json({ product });
    } catch (error) {
        logError('Error in getProductById controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            productId: req.params?.productId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createProduct = async (req, res) => {
    try {
        const { name, description, price, taxRateId, status, performedById, variationGroups } = req.body;

        if (!req.user) {
            logWarn('Unauthorized createProduct attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const businessId = req.user.businessId;

        if (!businessId) {
            logWarn('Product creation failed - user has no business', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "User is not assigned to any business" });
        }

        // Fetch business to check sector
        const business = await prisma.business.findUnique({
            where: { id: businessId },
            select: { sector: true }
        });

        if (!business) {
            logWarn('Product creation failed - business not found', {
                userId: req.user.id,
                email: req.user.email,
                businessId
            });
            return res.status(400).json({ error: "Business not found" });
        }

        const isCatering = business.sector === 'CATERING';

        // Validate product name
        const namePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!name?.trim() || !namePattern.test(name)) {
            logWarn('Product creation failed - invalid name', {
                userId: req.user.id,
                email: req.user.email,
                name
            });

            return res.status(400).json({ error: "Invalid product name" });
        }

        // Validate description (optional)
        if (description) {
            const descPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;
            if (!descPattern.test(description)) {
                logWarn('Product creation failed - invalid description', {
                    userId: req.user.id,
                    email: req.user.email,
                });
                return res.status(400).json({ error: "Invalid product description" });
            }
        }

        // Validate price
        if (!price || isNaN(price) || parseFloat(price) <= 0) {
            logWarn('Product creation failed - invalid price', {
                userId: req.user.id,
                email: req.user.email,
                price
            });

            return res.status(400).json({ error: "Invalid product price" });
        }

        // Validate product status
        const validStatuses = ["AVAILABLE", "UNAVAILABLE", "REMOVED"];
        if (!validStatuses.includes(status)) {
            logWarn('Product creation failed - invalid status', {
                userId: req.user.id,
                email: req.user.email,
                status,
                validStatuses
            });
            return res.status(400).json({ error: "Invalid product status" });
        }

        // Validate taxRateId (must exist)
        const taxRateExists = await prisma.taxRate.findUnique({ where: { id: taxRateId } });
        if (!taxRateExists) {
            logWarn('Product creation failed - invalid tax rate', {
                userId: req.user.id,
                email: req.user.email,
                taxRateId
            });
            return res.status(400).json({ error: "Invalid tax group" });
        }

        if (!isCatering && !performedById) {
            logWarn('Product creation failed - employee not selected', {
                userId: req.user.id,
                email: req.user.email,
                businessSector: business.sector
            });
            return res.status(400).json({ error: "Employee not selected" });
        }

        // Validate variation groups
        for (let group of variationGroups || []) {
            const groupPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
            if (!group.groupName?.trim() || !groupPattern.test(group.groupName)) {
                logWarn('Product creation failed - invalid variation group name', {
                    userId: req.user.id,
                    email: req.user.email,
                    groupName: group.groupName
                });
                return res.status(400).json({ error: "Invalid variation group name" });
            }

            for (let variation of group.variations || []) {
                const varPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
                if (!variation.variationName?.trim() || !varPattern.test(variation.variationName)) {
                    logWarn('Product creation failed - invalid variation name', {
                        userId: req.user.id,
                        email: req.user.email,
                        variationName: variation.variationName
                    });
                    return res.status(400).json({ error: "Invalid variation name" });
                }
                if (isNaN(variation.priceModifier)) {
                    logWarn('Product creation failed - invalid price modifier', {
                        userId: req.user.id,
                        email: req.user.email,
                        priceModifier: variation.priceModifier
                    });
                    return res.status(400).json({ error: "Invalid variation price modifier" });
                }
            }
        }

        const createdProduct = await prisma.$transaction(async (tx) => {
            const productData = {
                name,
                description,
                price: parseFloat(price),
                taxRateId: taxRateId,
                status,
                businessId,

                variationGroups: {
                    create: (variationGroups || []).map((group) => ({
                        group: group.groupName,
                        variations: {
                            create: (group.variations || []).map((v) => ({
                                option: v.variationName,
                                priceModifier: v.priceModifier
                            }))
                        }
                    }))
                }
            };

            if (performedById) {
                productData.performedById = performedById;
            }

            return await tx.product.create({
                data: productData,
                include: {
                    variationGroups: {
                        include: { variations: true }
                    }
                }
            });
        });

        logInfo('Product created successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            businessSector: business.sector,
            productId: createdProduct.id,
            productName: createdProduct.name,
            variationGroupCount: createdProduct.variationGroups.length,
            hasPerformedBy: !!performedById
        });

        res.status(201).json({ product: createdProduct });

    } catch (error) {
        logError('Error in createProduct controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId,
            productName: req.body?.name
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const { name, description, price, taxRateId, status, performedById, variationGroups } = req.body;

        if (!req.user) {
            logWarn('Unauthorized updateProduct attempt', {
                productId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }


        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: { variationGroups: { include: { variations: true } } }
        });

        if (!product) {
            logWarn('Product not found for update', {
                userId: req.user.id,
                email: req.user.email,
                productId
            });
            return res.status(404).json({ error: "Product not found" });
        } 

        if (status === "UNAVAILABLE" || status === "REMOVED") {
            const productWithChangedStatus = await prisma.product.update({
                where: { id: productId },
                data: { status }
            });

            logInfo('Product status updated', {
                userId: req.user.id,
                email: req.user.email,
                productId,
                productName: product.name,
                oldStatus: product.status,
                newStatus: status
            });

            return res.status(200).json({ product: productWithChangedStatus });
        }

        // Validate product name
        const namePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!name?.trim() || !namePattern.test(name)) {
            logWarn('Product update failed - invalid name', {
                userId: req.user.id,
                email: req.user.email,
                productId,
                name
            });
            return res.status(400).json({ error: "Invalid product name" });
        }

        // Validate description (optional)
        if (description) {
            const descPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;
            if (!descPattern.test(description)) {
                logWarn('Product update failed - invalid description', {
                    userId: req.user.id,
                    email: req.user.email,
                    productId
                });
                return res.status(400).json({ error: "Invalid product description" });
            }
        }

        // Validate price
        if (!price || isNaN(price) || parseFloat(price) <= 0) {
            logWarn('Product update failed - invalid price', {
                userId: req.user.id,
                email: req.user.email,
                productId,
                price
            });
            return res.status(400).json({ error: "Invalid product price" });
        }

        // Validate product status
        const validStatuses = ["AVAILABLE", "UNAVAILABLE", "REMOVED"];
        if (!validStatuses.includes(status)) {
            logWarn('Product update failed - invalid status', {
                userId: req.user.id,
                email: req.user.email,
                productId,
                status,
                validStatuses
            });
            return res.status(400).json({ error: "Invalid product status" });
        }

        // Validate taxRateId (must exist)
        const taxRateExists = await prisma.taxRate.findUnique({ where: { id: taxRateId } });
        if (!taxRateExists) {
            logWarn('Product update failed - invalid tax rate', {
                userId: req.user.id,
                email: req.user.email,
                productId,
                taxRateId
            });
            return res.status(400).json({ error: "Invalid tax group" });
        }

        // Validate variation groups
        for (let group of variationGroups || []) {
            const groupPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
            if (!group.group?.trim() || !groupPattern.test(group.group)) {
                logWarn('Product update failed - invalid variation group name', {
                    userId: req.user.id,
                    email: req.user.email,
                    productId,
                    groupName: group.group
                });
                return res.status(400).json({ error: "Invalid variation group name" });
            }

            for (let variation of group.variations || []) {
                const varPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
                if (!variation.option?.trim() || !varPattern.test(variation.option)) {
                    logWarn('Product update failed - invalid variation name', {
                        userId: req.user.id,
                        email: req.user.email,
                        productId,
                        variationName: variation.option
                    });
                    return res.status(400).json({ error: "Invalid variation name" });
                }
                if (isNaN(variation.priceModifier)) {
                    logWarn('Product update failed - invalid price modifier', {
                        userId: req.user.id,
                        email: req.user.email,
                        productId,
                        priceModifier: variation.priceModifier
                    });
                    return res.status(400).json({ error: "Invalid variation price modifier" });
                }
            }
        }

        await prisma.$transaction(async (tx) => {
            // Update main product
            const updatedProduct = await tx.product.update({
                where: { id: productId },
                data: {
                    name: name ?? product.name,
                    description: description ?? product.description,
                    price: price ?? product.price,
                    taxRateId: taxRateId ?? product.taxRateId,
                    status: status ?? product.status,
                    performedById: performedById
                }
                // include: { variationGroups: { include: { variations: true } } }
            });

            const existingGroupIds = product.variationGroups.map(g => g.id);
            const incomingGroupIds = variationGroups.map(g => g.id).filter(Boolean);

            // Delete removed variation groups (and cascade delete their variations)
            const groupsToDelete = existingGroupIds.filter(id => !incomingGroupIds.includes(id));
            if (groupsToDelete.length) {
                await tx.productVariation.deleteMany({
                    where: { groupId: { in: groupsToDelete } }
                });

                await tx.productVariationGroup.deleteMany({
                    where: { id: { in: groupsToDelete } }
                });
            }

            // Add new variation groups
            for (const group of variationGroups) {
                if (!group.id) {
                    // Create new group
                    const newGroup = await tx.productVariationGroup.create({
                        data: {
                            productId: productId,
                            group: group.group,
                            variations: {
                                create: group.variations.map(v => ({
                                    option: v.option,
                                    priceModifier: v.priceModifier
                                }))
                            }
                        },
                        include: { variations: true }
                    });
                } else {
                    // Existing group: add new variations, delete removed ones
                    const existingGroup = product.variationGroups.find(g => g.id === group.id);
                    const existingVarIds = existingGroup?.variations.map(v => v.id) || [];
                    const incomingVarIds = group.variations.map(v => v.id).filter(Boolean);

                    // Delete variations that were removed in the frontend
                    const varsToDelete = existingVarIds.filter(id => !incomingVarIds.includes(id));
                    if (varsToDelete.length) {
                        await tx.productVariation.deleteMany({
                            where: { id: { in: varsToDelete } }
                        });
                    }

                    // Add new variations
                    const newVariations = group.variations.filter(v => !v.id);
                    if (newVariations.length) {
                        await tx.productVariation.createMany({
                            data: newVariations.map(v => ({
                                groupId: group.id,
                                option: v.option,
                                priceModifier: v.priceModifier
                            }))
                        });
                    }
                }
            }
        });

        // Fetch final updated product with nested variationGroups and variations
        const finalProduct = await prisma.product.findUnique({
            where: { id: productId },
            include: { variationGroups: { include: { variations: true } } }
        });

        logInfo('Product updated successfully', {
            userId: req.user.id,
            email: req.user.email,
            productId,
            productName: finalProduct.name,
            variationGroupCount: finalProduct.variationGroups.length
        });


        res.status(200).json({ product: finalProduct });

    } catch (error) {
        logError('Error in updateProduct controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId,
            productId: req.params?.productId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized deleteProduct attempt', {
                productId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: { variationGroups: { include: { variations: true } } }
        });

        if (!product) {
            logWarn('Product not found for deletion', {
                userId: req.user.id,
                email: req.user.email,
                productId
            });
            return res.status(404).json({ error: "Product not found" });
        }

        await prisma.$transaction(async (tx) => {
            // Delete all variations first
            const variationIds = product.variationGroups.flatMap(group => group.variations.map(v => v.id));
            if (variationIds.length) {
                await tx.productVariation.deleteMany({
                    where: { id: { in: variationIds } }
                });
            }

            // Delete all variation groups
            const groupIds = product.variationGroups.map(g => g.id);
            if (groupIds.length) {
                await tx.productVariationGroup.deleteMany({
                    where: { id: { in: groupIds } }
                });
            }

            // Delete the product itself
            await tx.product.delete({
                where: { id: productId }
            });
        });

        logInfo('Product deleted successfully', {
            userId: req.user.id,
            email: req.user.email,
            productId,
            productName: product.name,
            variationGroupCount: product.variationGroups.length
        });

        res.status(200).json({ message: "Product and its variations deleted successfully" });
    } catch (error) {
        logError('Error in deleteProduct controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            productId: req.params?.productId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProductsForReservations = async (req, res) => {
    try {

        if (!req.user) {
            logWarn('Unauthorized getProductsForReservations attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const businessId = req.user.businessId;

        if (!businessId) {
            logWarn('getProductsForReservations failed - user has no business', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "User is not assigned to any business" });
        }

        const products = await prisma.product.findMany({
            where: {
                businessId,
                status: "AVAILABLE"
            },
            select: {
                id: true,
                name: true,
                description: true
            },
            orderBy: { name: "asc" }
        });

        logInfo('Products for reservations fetched successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            productCount: products.length
        });

        res.status(200).json({ products });
    } catch (error) {
        logError('Error in getProductsForReservations controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};