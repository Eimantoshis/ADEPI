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

export const createPlace = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { placeName, type } = req.body;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!placeName || !type) {
            return res.status(400).json({ error: "Place name and type are required" });
        }

        const validTypes = ['TABLE', 'SEAT', 'ROOM'];
        if (!validTypes.includes(type)) {
            return res.status(400).json({ error: "Invalid place type. Must be TABLE, SEAT, or ROOM" });
        }
        const business = await prisma.business.findUnique({
            where: { id: businessId }
        });

        if (!business) {
            return res.status(404).json({ error: "Business not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && business.owner === req.user.id);

        if (!hasAccess) {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const existingPlace = await prisma.place.findFirst({
            where: {
                businessId,
                placeName
            }
        });

        if (existingPlace) {
            return res.status(400).json({ error: "A place with this name already exists in this business" });
        }

        const place = await prisma.place.create({
            data: {
                businessId,
                placeName,
                type
            }
        });

        res.status(201).json({
            message: "Place created successfully",
            place
        });

    } catch (error) {
        console.log("Error in createPlace controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};


export const deletePlace = async (req, res) => {
    try {
        const { placeId } = req.params;

        if (!req.user) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const place = await prisma.place.findUnique({
            where: { id: placeId },
            include: {
                business: true,
                _count: {
                    select: {
                        orders: true,
                        reservations: true
                    }
                }
            }
        });

        if (!place) {
            return res.status(404).json({ error: "Place not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && place.business.owner === req.user.id);

        if (!hasAccess) {
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        if (place._count.orders > 0) {
            return res.status(400).json({ 
                error: `Cannot delete place with order history (${place._count.orders} orders). This place has been used and must be kept for accounting records.` 
            });
        }


        // Check if place has future reservations
        const futureReservations = await prisma.reservation.count({
            where: {
                places: {
                    some: {
                        id: placeId
                    }
                },
                endTime: {
                    gte: new Date()
                }
            }
        });

        if (futureReservations > 0) {
            return res.status(400).json({ 
                error: "Cannot delete place with future reservations. Please cancel all future reservations first." 
            });
        }

        
        await prisma.place.delete({
            where: { id: placeId }
        });

        res.status(200).json({
            message: "Place deleted successfully"
        });

    } catch (error) {
        console.log("Error in deletePlace controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};