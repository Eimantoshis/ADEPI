import prisma from "../db.js";
import { logInfo, logError, logWarn } from "../lib/logger.js";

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

        const occupiedCount = places.filter(p => p.isOccupied).length;
        logInfo('Places retrieved by business', {
            userId: req.user?.id,
            email: req.user?.email,
            businessId,
            occupiedPlaces: occupiedCount,
            placeCount: places.length
        });

        res.json({ places });
    } catch (err) {
        logError('Error in getPlacesByBusiness controller', err, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.params?.businessId
        });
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
        logWarn('getOccupiedPlaces failed - missing time parameters', {
            userId: req.user?.id,
            email: req.user?.email,
            businessId,
            hasStartTime: !!startTime,
            hasEndTime: !!endTime
        });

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

        logInfo('Occupied places retrieved', {
            userId: req.user?.id,
            email: req.user?.email,
            businessId,
            startTime,
            endTime,
            excludeReservationId: excludeReservationId || null,
            occupiedCount: occupiedPlaces.length
        });

        res.json({ occupiedPlaces: occupiedPlaces.map(p => p.id) });
    } catch (err) {
        logError('Error in getOccupiedPlaces controller', err, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.params?.businessId,
            startTime,
            endTime
        });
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

        if (!req.user) {
            logWarn('Unauthorized getPlaces attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }


        const businessId = req.user.businessId;

        if (!businessId) {
            logWarn('getPlaces failed - user has no business', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "User is not assigned to any business" });
        }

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

        const occupiedCount = places.filter(p => p.isOccupied).length;

        logInfo('Places retrieved for orders', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            totalPlaces: places.length,
            freePlaces: places.length - occupiedCount
        });

        res.status(200).json({ places });
    } catch (error) {
        logError('Error in getPlaces controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
}

/**
 * GET /api/places/next-free
 * ORDER'S LOGIC
 */
export async function getNextFreePlace(req, res) {
    try {
        if (!req.user) {
            logWarn('Unauthorized getNextFreePlace attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const businessId = req.user.businessId;

        if (!businessId) {
            logWarn('getNextFreePlace failed - user has no business', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(400).json({ error: "User is not assigned to any business" });
        }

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
            logWarn('No free place available', {
                userId: req.user.id,
                email: req.user.email,
                businessId
            });
            return res.status(404).json({
                error: "No free place found (all are in progress)",
            });
        }

        logInfo('Next free place retrieved', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            placeId: place.id,
            placeName: place.placeName
        });

        res.status(200).json({ place });
    } catch (error) {
        logError('Error in getNextFreePlace controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });

        res.status(500).json({ error: "Internal server error" });
    }
}

export const createPlace = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { placeName, type } = req.body;

        if (!req.user) {
            logWarn('Unauthorized createPlace attempt', {
                businessId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!placeName || !type) {
            logWarn('Place creation failed - missing required fields', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                hasPlaceName: !!placeName,
                hasType: !!type
            });
            return res.status(400).json({ error: "Place name and type are required" });
        }

        const validTypes = ['TABLE', 'SEAT', 'ROOM'];
        if (!validTypes.includes(type)) {
            logWarn('Place creation failed - invalid type', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                providedType: type,
                validTypes
            });
            return res.status(400).json({ error: "Invalid place type. Must be TABLE, SEAT, or ROOM" });
        }
        const business = await prisma.business.findUnique({
            where: { id: businessId }
        });

        if (!business) {
            logWarn('Place creation failed - business not found', {
                userId: req.user.id,
                email: req.user.email,
                businessId
            });
            return res.status(404).json({ error: "Business not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && business.owner === req.user.id);

        if (!hasAccess) {
            logWarn('Forbidden createPlace attempt', {
                userId: req.user.id,
                userRole: req.user.role,
                email: req.user.email,
                businessId,
                businessOwner: business.owner
            });

            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        const existingPlace = await prisma.place.findFirst({
            where: {
                businessId,
                placeName
            }
        });

        if (existingPlace) {
            logWarn('Place creation failed - name already exists', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                placeName,
                existingPlaceId: existingPlace.id
            });
            return res.status(400).json({ error: "A place with this name already exists in this business" });
        }

        const place = await prisma.place.create({
            data: {
                businessId,
                placeName,
                type
            }
        });

        logInfo('Place created successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            placeId: place.id,
            placeName: place.placeName,
            type: place.type
        });

        res.status(201).json({
            message: "Place created successfully",
            place
        });

    } catch (error) {
        logError('Error in createPlace controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.params?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};


export const deletePlace = async (req, res) => {
    try {
        const { placeId } = req.params;

        if (!req.user) {
            logWarn('Unauthorized deletePlace attempt', {
                placeId,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const place = await prisma.place.findUnique({
            where: { id: placeId },
            include: {
                business: true,
                _count: {
                    select: {
                        orders: true,
                    }
                }
            }
        });

        if (!place) {
            logWarn('Place not found for deletion', {
                userId: req.user.id,
                email: req.user.email,
                placeId
            });
            return res.status(404).json({ error: "Place not found" });
        }

        const hasAccess = 
            req.user.role === 'SUPER_ADMIN' || 
            (req.user.role === 'BUSINESS_ADMIN' && place.business.owner === req.user.id);

        if (!hasAccess) {
            logWarn('Forbidden deletePlace attempt', {
                userId: req.user.id,
                userRole: req.user.role,
                email: req.user.email,
                placeId,
                businessId: place.businessId,
                businessOwner: place.business.owner
            });
            return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
        }

        if (place._count.orders > 0) {
            logWarn('Place deletion blocked - has order history', {
                userId: req.user.id,
                email: req.user.email,
                placeId,
                placeName: place.placeName,
                businessId: place.businessId,
                orderCount: place._count.orders
            });
            return res.status(400).json({ 
                error: `Cannot delete place with order history (${place._count.orders} orders). This place has been used and must be kept for accounting records.` 
            });
        }


        // Check if place has future/active reservations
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
            logWarn('Place deletion blocked - has future reservations', {
                userId: req.user.id,
                email: req.user.email,
                placeId,
                placeName: place.placeName,
                businessId: place.businessId,
                futureReservationCount: futureReservations
            });
            return res.status(400).json({ 
                error: "Cannot delete place with future reservations. Please cancel all future reservations first." 
            });
        }

        
        await prisma.place.delete({
            where: { id: placeId }
        });

        logInfo('Place deleted successfully', {
            userId: req.user.id,
            email: req.user.email,
            placeId,
            placeName: place.placeName,
            businessId: place.businessId,
            type: place.type
        });

        res.status(200).json({
            message: "Place deleted successfully"
        });

    } catch (error) {
        logError('Error in deletePlace controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            placeId: req.params?.placeId
        });
        res.status(500).json({ error: "Internal server error" });
    }
};