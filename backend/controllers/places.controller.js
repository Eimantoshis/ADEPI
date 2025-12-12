import prisma from "../db.js";

export async function getPlacesByBusiness(req, res) {
    const { businessId } = req.params;

    try {
        const places = await prisma.place.findMany({
            where: {
                businessId
            },
            orderBy: {
                placeName: "asc"
            }
        });

        res.json(places);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch places" });
    }
}

export async function getOccupiedPlaces(req, res) {
    const { businessId } = req.params;
    const { startTime, endTime, excludeReservationId } = req.query;

    if (!startTime || !endTime) {
        return res.status(400).json({
            error: "startTime and endTime are required"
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
                                : {}
                        ]
                    }
                }
            },
            select: { id: true }
        });

        res.json(occupiedPlaces.map(p => p.id));
    } catch (err) {
        console.error("getOccupiedPlaces error:", err);
        res.status(500).json({ error: "Failed to fetch occupied places" });
    }
}
