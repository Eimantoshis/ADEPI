import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();

export const getProducts = async (req, res) => {
    try {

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

        res.status(200).json({ products: productsWithTax  });
    } catch (error) {
        console.log("Error in getProducts controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProductById = async (req, res) => {
    try {
        const { productId } = req.params;

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: {
                variationGroups: {
                    include: { variations: true }
                }
            }
        });

        if (!product) {
            return res.status(404).json({ error: "Product not found" });
        }

        res.status(200).json({ product });
    } catch (error) {
        console.log("Error in getProductById controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const createProduct = async (req, res) => {
    try {
        const { name, description, price, taxRateId, status, variationGroups } = req.body;

        // Validate product name
        const namePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!name?.trim() || !namePattern.test(name)) {
            return res.status(400).json({ error: "Invalid product name" });
        }

        // Validate description (optional)
        if (description) {
            const descPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;
            if (!descPattern.test(description)) {
                return res.status(400).json({ error: "Invalid product description" });
            }
        }

        // Validate price
        if (!price || isNaN(price) || parseFloat(price) <= 0) {
            return res.status(400).json({ error: "Invalid product price" });
        }

        // Validate product status
        const validStatuses = ["AVAILABLE", "UNAVAILABLE", "REMOVED"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: "Invalid product status" });
        }

        // Validate taxRateId (must exist)
        const taxRateExists = await prisma.taxRate.findUnique({ where: { id: taxRateId } });
        if (!taxRateExists) {
            return res.status(400).json({ error: "Invalid tax group" });
        }

        // Validate variation groups
        for (let group of variationGroups || []) {
            const groupPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
            if (!group.groupName?.trim() || !groupPattern.test(group.groupName)) {
                return res.status(400).json({ error: "Invalid variation group name" });
            }

            for (let variation of group.variations || []) {
                const varPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
                if (!variation.variationName?.trim() || !varPattern.test(variation.variationName)) {
                    return res.status(400).json({ error: "Invalid variation name" });
                }
                if (isNaN(variation.priceModifier)) {
                    return res.status(400).json({ error: "Invalid variation price modifier" });
                }
            }
        }

        const businessId = req.user.businessId;

        const createdProduct = await prisma.$transaction(async (tx) => {
            return await tx.product.create({
                data: {
                    name,
                    description,
                    price: parseFloat(price),
                    taxRateId: taxRateId,
                    status,
                    businessId,

                    // Nested creation of variation groups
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
                },
                include: {
                    variationGroups: {
                        include: { variations: true }
                    }
                }
            });
        });

        res.status(201).json({ product: createdProduct });

    } catch (error) {
        console.log("Error in createProduct:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const { name, description, price, taxRateId, status, variationGroups } = req.body;

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: { variationGroups: { include: { variations: true } } }
        });

        if (!product) return res.status(404).json({ error: "Product not found" });

        if (status === "UNAVAILABLE" || status === "REMOVED") {
            const productWithChangedStatus = await prisma.product.update({
                where: { id: productId },
                data: { status }
            });

            return res.status(200).json({ product: productWithChangedStatus });
        }

        // Validate product name
        const namePattern = /^(?!\s)[\p{L}0-9&\-_\. ]{2,50}(?<!\s)$/u;
        if (!name?.trim() || !namePattern.test(name)) {
            return res.status(400).json({ error: "Invalid product name" });
        }

        // Validate description (optional)
        if (description) {
            const descPattern = /^(?!\s)[\p{L}0-9 .,!?'"()&-]{0,500}(?<!\s)$/u;
            if (!descPattern.test(description)) {
                return res.status(400).json({ error: "Invalid product description" });
            }
        }

        // Validate price
        if (!price || isNaN(price) || parseFloat(price) <= 0) {
            return res.status(400).json({ error: "Invalid product price" });
        }

        // Validate product status
        const validStatuses = ["AVAILABLE", "UNAVAILABLE", "REMOVED"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ error: "Invalid product status" });
        }

        // Validate taxRateId (must exist)
        const taxRateExists = await prisma.taxRate.findUnique({ where: { id: taxRateId } });
        if (!taxRateExists) {
            return res.status(400).json({ error: "Invalid tax group" });
        }

        // Validate variation groups
        for (let group of variationGroups || []) {
            const groupPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
            if (!group.group?.trim() || !groupPattern.test(group.group)) {
                return res.status(400).json({ error: "Invalid variation group name" });
            }

            for (let variation of group.variations || []) {
                const varPattern = /^(?!\s)[\p{L}0-9 \-_&]{1,30}(?<!\s)$/u;
                if (!variation.option?.trim() || !varPattern.test(variation.option)) {
                    return res.status(400).json({ error: "Invalid variation name" });
                }
                if (isNaN(variation.priceModifier)) {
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
                    status: status ?? product.status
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

        res.status(200).json({ product: finalProduct });

    } catch (error) {
        console.log("Error in updateProduct controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        const product = await prisma.product.findUnique({
            where: { id: productId },
            include: { variationGroups: { include: { variations: true } } }
        });

        if (!product) {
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

        res.status(200).json({ message: "Product and its variations deleted successfully" });
    } catch (error) {
        console.log("Error in deleteProduct controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

export const getProductsForReservations = async (req, res) => {
    try {
        const businessId = req.user.businessId;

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

        res.status(200).json({ products });
    } catch (error) {
        console.error("Error in getProductsForReservations controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};