import prisma from "../db.js";
import { logInfo, logError, logWarn } from "../lib/logger.js";

/**
 * POST /reservations
 * Create a reservation
 */
export async function createReservation(req, res) {
    try {
        if (!req.user) {
            logWarn('Unauthorized createReservation attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }
    
        const businessId = req.user.businessId;
        
        if (!businessId) {
            logWarn('Reservation creation failed - user has no business', {
                userId: req.user.id,
                email: req.user.email
            });
            return res.status(401).json({ error: "Unauthorized: no business context" });
        }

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

        if (!name || !phoneNumber || !startTime || !endTime) {
            logWarn('Reservation creation failed - missing required fields', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                hasName: !!name,
                hasPhoneNumber: !!phoneNumber,
                hasStartTime: !!startTime,
                hasEndTime: !!endTime
            });
            return res.status(400).json({ error: "Name, phone number, start time, and end time are required" });
        }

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

        logInfo('Reservation created successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            reservationId: reservation.id,
            reservationName: reservation.name,
            startTime: reservation.startTime,
            endTime: reservation.endTime,
            numberOfPeople: reservation.numberOfPeople,
            placeCount: places?.length || 0,
            productCount: products?.length || 0
        });


        res.status(201).json({ reservation });
    } catch (error) {
        logError('Error in createReservation controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
}



/**
 * GET /reservations/by-period?fromDate=...&toDate=...
 */
export async function getReservationsByPeriod(req, res) {
    try {
        if (!req.user) {
            logWarn('Unauthorized getReservationsByPeriod attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const { fromDate, toDate } = req.query;

        if (!fromDate || !toDate) {
            logWarn('Reservation fetch by period failed - missing date parameters', {
                userId: req.user.id,
                email: req.user.email,
                hasFromDate: !!fromDate,
                hasToDate: !!toDate
            });
            return res.status(400).json({ error: "Missing query params" });
        }

        const from = new Date(fromDate);
        const to = new Date(toDate);

        let filterByUser = {};

        // Business admins see all their businesses' reservations
        if (req.user.role === "BUSINESS_ADMIN") {
            const ownedBusinesses = await prisma.business.findMany({
                where: { owner: req.user.id },
                select: { id: true }
            });

            const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

            filterByUser = {
                businessId: { in: ownedBusinessesIds }
            };
        } else {
            // Workers/Managers see only their business's reservations
            const businessId = req.user.businessId;
            if (!businessId) {
                logWarn('Reservation fetch by period failed - user has no business', {
                    userId: req.user.id,
                    email: req.user.email
                });
                return res.status(401).json({ error: "Unauthorized: no business context" });
            }
            filterByUser = {
                businessId: businessId
            };
        }

        // Find reservations that overlap with the period
        const reservations = await prisma.reservation.findMany({
            where: {
                ...filterByUser,
                startTime: { lt: to },   
                endTime: { gt: from }    
            },
            include: {
                places: true,
                products: true,
                business: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: { startTime: 'asc' }
        });

        logInfo('Reservations retrieved by period', {
            userId: req.user.id,
            email: req.user.email,
            businessId: req.user.businessId,
            role: req.user.role,
            fromDate,
            toDate,
            reservationCount: reservations.length
        });

        res.status(200).json({ reservations });

    } catch (error) {
        logError('Error in getReservationsByPeriod controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId,
            fromDate: req.query?.fromDate,
            toDate: req.query?.toDate
        });
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function getAllReservations(req, res) {
    try {
        if (!req.user) {
            logWarn('Unauthorized getAllReservations attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        let filterByUser = {};

        // Business admins see all their businesses' reservations
        if (req.user.role === "BUSINESS_ADMIN") {
            const ownedBusinesses = await prisma.business.findMany({
                where: { owner: req.user.id },
                select: { id: true }
            });

            const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

            filterByUser = {
                businessId: { in: ownedBusinessesIds }
            };
        } else {
            // Workers/Managers see only their business's reservations
            const businessId = req.user.businessId;
            if (!businessId) {
                logWarn('All reservations fetch failed - user has no business', {
                    userId: req.user.id,
                    email: req.user.email
                });
                return res.status(401).json({ error: "Unauthorized: no business context" });
            }
            filterByUser = {
                businessId: businessId
            };
        }

        const reservations = await prisma.reservation.findMany({
            where: filterByUser,
            include: {
                places: true,
                products: true,
                business: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: { startTime: "asc" }
        });

        logInfo('All reservations retrieved', {
            userId: req.user.id,
            email: req.user.email,
            businessId: req.user.businessId,
            role: req.user.role,
            reservationCount: reservations.length
        });

        res.status(200).json({ reservations });
    } catch (error) {
        logError('Error in getAllReservations controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function getUpcomingReservations(req, res) {
    try {
        if (!req.user) {
            logWarn('Unauthorized getUpcomingReservations attempt', {
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const currentTime = new Date();
        let filterByUser = {};

        // Business admins see all their businesses' reservations
        if (req.user.role === "BUSINESS_ADMIN") {
            const ownedBusinesses = await prisma.business.findMany({
                where: { owner: req.user.id },
                select: { id: true }
            });

            const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

            filterByUser = {
                businessId: { in: ownedBusinessesIds },
                startTime: { gt: currentTime }
            };
        } else {
            // Workers/Managers see only their business's reservations
            const businessId = req.user.businessId;
            if (!businessId) {
                logWarn('Upcoming reservations fetch failed - user has no business', {
                    userId: req.user.id,
                    email: req.user.email
                });
                return res.status(401).json({ error: "Unauthorized: no business context" });
            }
            filterByUser = {
                businessId: businessId,
                startTime: { gt: currentTime }
            };
        }

        const reservations = await prisma.reservation.findMany({
            where: filterByUser,
            include: {
                places: {
                    select: {
                        id: true,
                        placeName: true, 
                        type: true
                    }
                },
                products: true,
                business: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            },
            orderBy: { startTime: "asc" }
        });

        logInfo('Upcoming reservations retrieved', {
            userId: req.user.id,
            email: req.user.email,
            businessId: req.user.businessId,
            role: req.user.role,
            reservationCount: reservations.length
        });

        res.status(200).json({ reservations });
    } catch (error) {
        logError('Error in getUpcomingReservations controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId
        });
        res.status(500).json({ error: "Internal server error" });
    }
}

// GET /api/reservations/upcoming
export async function getUpcomingReservationsCount(req, res) {
  try {
    if (!req.user) {
      logWarn('Unauthorized getUpcomingReservationsCount attempt', { 
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    let filterByUser = {};

    if(req.user.role === "BUSINESS_ADMIN") {
      const ownedBusinesses = await prisma.business.findMany({
        where : { owner: req.user.id },
        select: { id: true }
      })

      const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

      filterByUser = {
        businessId: { in: ownedBusinessesIds }
      }
    } else {
      filterByUser = {
        businessId: req.user.businessId,
      }
    }

    const currentTime = new Date();

    const count = await prisma.reservation.count({
      where: {
        ...filterByUser,
        startTime: { gt: currentTime },
      },
    });

    logInfo("Upcoming reservations count retrieved successfully", {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      upcomingReservationsCount: count
    });

    res.status(200).json({ count });
  } catch (error) {
    logError('Error in getUpcomingReservationsCount controller', error, {
      userId: req.user?.id,
      email: req.user?.email
    });
    res.status(500).json({ error: "Internal server error" });
  }
}

// PUT 
export async function updateReservation(req, res) {
    try {
        const { id } = req.params;

        if (!req.user) {
            logWarn('Unauthorized updateReservation attempt', {
                reservationId: id,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const businessId = req.user.businessId;
        if (!businessId) {
            logWarn('Reservation update failed - user has no business', {
                userId: req.user.id,
                email: req.user.email,
                reservationId: id
            });
            return res.status(401).json({ error: "Unauthorized: no business context" });
        }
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

        if (!name || !phoneNumber || !startTime || !endTime) {
            logWarn('Reservation update failed - missing required fields', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                reservationId: id,
                hasName: !!name,
                hasPhoneNumber: !!phoneNumber,
                hasStartTime: !!startTime,
                hasEndTime: !!endTime
            });
            return res.status(400).json({ error: "Name, phone number, start time, and end time are required" });
        }

        const existingReservation = await prisma.reservation.findUnique({
            where: { id }
        });

        if (!existingReservation) {
            logWarn('Reservation not found for update', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                reservationId: id
            });
            return res.status(404).json({ error: "Reservation not found" });
        }

        if (existingReservation.businessId !== businessId) {
            logWarn('Forbidden reservation update attempt - different business', {
                userId: req.user.id,
                email: req.user.email,
                userBusinessId: businessId,
                reservationBusinessId: existingReservation.businessId,
                reservationId: id
            });
            return res.status(403).json({ error: "Forbidden: Cannot update reservation from another business" });
        }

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

        logInfo('Reservation updated successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            reservationId: updated.id,
            reservationName: updated.name,
            startTime: updated.startTime,
            endTime: updated.endTime,
            numberOfPeople: updated.numberOfPeople,
            placeCount: places?.length || 0,
            productCount: products?.length || 0
        });

        res.status(200).json({ reservation: updated });
    } catch (error) {
        logError('Error in updateReservation controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId,
            reservationId: req.params?.id
        });
        res.status(500).json({ error: "Internal server error" });
    }
}

export async function deleteReservation(req, res) {
    try {
        const { id } = req.params;

        if (!req.user) {
            logWarn('Unauthorized deleteReservation attempt', {
                reservationId: id,
                ip: req.ip
            });
            return res.status(401).json({ error: "Unauthorized" });
        }

        const businessId = req.user.businessId;

        if (!businessId) {
            logWarn('Reservation deletion failed - user has no business', {
                userId: req.user.id,
                email: req.user.email,
                reservationId: id
            });
            return res.status(400).json({ error: "User is not assigned to any business" });
        }

        const reservation = await prisma.reservation.findUnique({
            where: { id },
            include: {
                places: true,
                products: true
            }
        });

        if (!reservation) {
            logWarn('Reservation not found for deletion', {
                userId: req.user.id,
                email: req.user.email,
                businessId,
                reservationId: id
            });
            return res.status(404).json({ error: "Reservation not found" });
        }

        if (reservation.businessId !== businessId) {
            logWarn('Forbidden reservation deletion attempt - different business', {
                userId: req.user.id,
                email: req.user.email,
                userBusinessId: businessId,
                reservationBusinessId: reservation.businessId,
                reservationId: id
            });
            return res.status(403).json({ error: "Forbidden: Cannot delete reservation from another business" });
        }

        await prisma.reservation.delete({
            where: { id }
        });

        logInfo('Reservation deleted successfully', {
            userId: req.user.id,
            email: req.user.email,
            businessId,
            reservationId: id,
            reservationName: reservation.name,
            startTime: reservation.startTime,
            endTime: reservation.endTime,
            placeCount: reservation.places?.length || 0,
            productCount: reservation.products?.length || 0
        });

        res.status(200).json({ message: "Reservation deleted successfully" });
    } catch (error) {
        logError('Error in deleteReservation controller', error, {
            userId: req.user?.id,
            email: req.user?.email,
            businessId: req.user?.businessId,
            reservationId: req.params?.id
        });
        res.status(500).json({ error: "Internal server error" });
    }
}