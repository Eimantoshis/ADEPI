import prisma from "../db.js";

/**
 * POST /reservations
 * Create a reservation
 */
export async function createReservation(req, res) {
    const businessId = req.user?.businessId;
    if (!businessId) {
        return res.status(401).json({ error: "Unauthorized: no business context" });
    }
    try {
        const {
            name,
            phoneNumber,
            numberOfPeople,
            startTime,
            endTime,
            request,
            userId,
            places,
            products
        } = req.body;

        const reservation = await prisma.reservation.create({
            data: {
                businessId,
                name,
                phoneNumber,
                numberOfPeople: numberOfPeople ? Number(numberOfPeople) : null,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                request: request ?? null,
                userId: userId ?? null,

                places: places?.length
                    ? { connect: places.map(id => ({ id })) }
                    : undefined,

                products: products?.length
                    ? { connect: products.map(id => ({ id })) }
                    : undefined
            }
        });

        res.status(201).json({ reservation });
    } catch (error) {
        console.error("Error in createReservation controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}



/**
 * GET /reservations/by-period?fromDate=...&toDate=...
 */
export async function getReservationsByPeriod(req, res) {
    const businessId = req.user?.businessId;
    if (!businessId) {
        return res.status(401).json({ error: "Unauthorized: no business context" });
    }
    try {
        const { fromDate, toDate } = req.query;

        if (!fromDate || !toDate) {
            return res.status(400).json({ error: "Missing query params" });
        }

        const from = new Date(fromDate);
        const to = new Date(toDate);

        // Find reservations that overlap with the period
        const reservations = await prisma.reservation.findMany({
            where: {
                businessId,
                startTime: { lt: to },   
                endTime: { gt: from }    
            },
            include: {
                places: true,
                products: true,
            },
            orderBy: { startTime: 'asc' }
        });

        res.status(200).json({ reservations });

    } catch (error) {
        console.error("Error in getReservationsByPeriod controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function getAllReservations(req, res) {
    const businessId = req.user?.businessId;
    if (!businessId) {
        return res.status(401).json({ error: "Unauthorized: no business context" });
    }
    try {
        const reservations = await prisma.reservation.findMany({
            where: { businessId },
            include: {
                places: true,
                products: true,
            },
            orderBy: { startTime: "asc" }
        });

        res.status(200).json({ reservations });
    } catch (error) {
        console.error("Error in getAllReservations controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}

// PUT 
export async function updateReservation(req, res) {
    const businessId = req.user?.businessId;
    if (!businessId) {
        return res.status(401).json({ error: "Unauthorized: no business context" });
    }
    try {
        const { id } = req.params;
        const {
            name,
            phoneNumber,
            numberOfPeople,
            startTime,
            endTime,
            request,
            userId,
            places,
            products
        } = req.body;

        const updated = await prisma.reservation.update({
            where: { id },
            data: {
                businessId,
                name,
                phoneNumber,
                numberOfPeople: numberOfPeople ? Number(numberOfPeople) : null,
                startTime: new Date(startTime),
                endTime: new Date(endTime),
                request,
                userId,

                places: {
                    set: [],
                    connect: places?.map(id => ({ id })) ?? []
                },

                products: {
                    set: [],
                    connect: products?.map(id => ({ id })) ?? []
                }
            }
        });

        res.status(200).json({ reservation: updated });
    } catch (error) {
        console.error("Error in updateReservation controller:", error);
        res.status(500).json({ error: "Internal server error" });
    }
}