import prisma from "../db.js";

/**
 * GET /api/businesses/:businessId/places
 * Used In:
 * - reservations page (f.e. Table list)
 * - Common UI
 */
export async function getPlacesByBusiness(req, res) {
    const { businessId } = req.params;

    try {
        const places = await prisma.place.findMany({
            where: { businessId },
            orderBy: { placeName: "asc" },
        });

        res.json({ places });
    } catch (err) {
        console.error("Error in getPlacesByBusiness controller:", err);
        res.status(500).json({ error: "Internal server error" });
    }
}

/**
 * GET /api/businesses/:businessId/places/occupied
 * Params:
 *  - startTime
 *  - endTime
 *  - excludeReservationId (optional, edit mode)
 *
 * ONLY IN RESERVATION LOGIC
 */
export async function getOccupiedPlaces(req, res) {
    const { businessId } = req.params;
    const { startTime, endTime, excludeReservationId } = req.query;

    if (!startTime || !endTime) {
        return res.status(400).json({
            error: "startTime and endTime are required",
        });
    }

    try {
        const occupiedPlaces = await prisma.place.findMany({
            where: {
                businessId,
                reservations: {
                    some: {
                        AND: [
                            { startTime: { lt: new Date(endTime) } },
                            { endTime: { gt: new Date(startTime) } },
                            excludeReservationId
                                ? { id: { not: excludeReservationId } }
                                : {},
                        ],
                    },
                },
            },
            select: { id: true },
        });

        res.json({ occupiedPlaces: occupiedPlaces.map(p => p.id) });
    } catch (err) {
        console.error("Error in getOccupiedPlaces controller:", err);
        res.status(500).json({ error: "Internal server error" });
    }
}

/**
 * GET /api/places
 * ORDERS LOGIC
 * (POS / live work)
 */
export async function getPlaces(req, res) {
    try {
        const businessId = req.user.businessId;

        const placesRaw = await prisma.place.findMany({
            where: { businessId },
            include: {
                orders: {
                    where: { status: "IN_PROGRESS" },
                    select: { id: true },
                },
            },
            orderBy: { placeName: "asc" },
        });

        const places = placesRaw.map(p => ({
            id: p.id,
            placeName: p.placeName,
            type: p.type,
            isOccupied: p.orders.length > 0,
        }));

        res.status(200).json({ places });
    } catch (error) {
        console.error("Error in getPlaces controller:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}

/**
 * GET /api/places/next-free
 * ORDER'S LOGIC
 */
export async function getNextFreePlace(req, res) {
    try {
        const businessId = req.user.businessId;

        const place = await prisma.place.findFirst({
            where: {
                businessId,
                orders: {
                    none: { status: "IN_PROGRESS" },
                },
            },
            orderBy: { placeName: "asc" },
        });

        if (!place) {
            return res.status(404).json({
                error: "No free place found (all are in progress)",
            });
        }

        res.status(200).json({ place });
    } catch (error) {
        console.error("Error in getNextFreePlace controller:", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
}