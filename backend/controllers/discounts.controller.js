import prisma from "../db.js";

export async function getActiveDiscounts(req, res) {
    try {
        const now = new Date();

        const discounts = await prisma.discount.findMany({
            where: {
                businessId: req.user.businessId,
                startDate: { lte: now },
                OR: [{ endDate: null }, { endDate: { gte: now } }],
            },
            include: {
                products: { select: { id: true } },
            },
            orderBy: { amount: "desc" },
        });

        res.status(200).json({ discounts });
    } catch (err) {
        console.error("Error in getActiveDiscounts controller", err);
        res.status(500).json({ error: "Internal server error" });
    }
}
