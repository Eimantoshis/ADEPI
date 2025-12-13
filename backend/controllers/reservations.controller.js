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

        res.status(201).json(reservation);
    } catch (error) {
        console.error("CREATE RESERVATION ERROR:", error);
        res.status(500).json({ error: error.message });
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

        const reservations = await prisma.reservation.findMany({
            where: {
                businessId,
                startTime: { gte: new Date(fromDate) },
                endTime: { lte: new Date(toDate) }
            },
            include: {
                places: true,
                products: true,
            },
            orderBy: { startTime: 'asc' }
        });

        res.json(reservations);

    } catch (error) {
        console.error("GET RESERVATIONS PERIOD ERROR:", error);
        res.status(500).json({ error: error.message });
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

        res.json(reservations);
    } catch (error) {
        console.error("GET ALL RESERVATIONS ERROR:", error);
        res.status(500).json({ error: error.message });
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

        res.json(updated);
    } catch (error) {
        console.error("UPDATE RESERVATION ERROR:", error);
        res.status(500).json({ error: error.message });
    }
}