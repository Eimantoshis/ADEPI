import prisma from "../db.js";
import { logInfo, logError, logWarn } from "../lib/logger.js";
import Stripe from "stripe"
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY); // Add this line


async function findNextFreePlaceId(businessId) {
  const freePlace = await prisma.place.findFirst({
    where: {
      businessId,
      orders: {
        none: {
          status: "IN_PROGRESS",
        },
      },
    },
    orderBy: { placeName: "asc" },
  });

  // jei nėra visiškai laisvų – padaro table 1
  if (!freePlace) {
    const anyPlace = await prisma.place.findFirst({
      where: { businessId },
      orderBy: { placeName: "asc" },
    });
    return anyPlace ? anyPlace.id : null;
  }

  return freePlace.id;
}


// GET /api/orders?status=IN_PROGRESS
export const getOrders = async (req, res) => {
  try {
    const { status } = req.query;

    if (!req.user) {
      logWarn('Unauthorized getOrders attempt', {
        ip: req.ip,
        queryStatus: status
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
        business: {
          users: { some: { id: req.user.id } },
        }
      }
    }

    const where = {
      ...filterByUser,
    };

    if (status) {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      include: { place: true, items: { include: { product: true } }, employee: true },
      orderBy: { dateTime: "desc" },
    });

    logInfo('Orders retrieved successfully', {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      status: status || 'all',
      orderCount: orders.length
    });

    res.status(200).json({ orders });
  } catch (error) {
    logError('Error in getOrders controller', error, {
      userId: req.user?.id,
      email: req.user?.email,
      queryStatus: req.query?.status
    });
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/orders/closed
export const getClosedOrders = async (req, res) => {
  try {
    if (!req.user) {
      logWarn('Unauthorized getClosedOrders attempt', {
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    let filterByUser = {};

    if (req.user.role === "BUSINESS_ADMIN") {
      const ownedBusinesses = await prisma.business.findMany({
        where: { owner: req.user.id },
        select: { id: true }
      })

      const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

      filterByUser = {
        businessId: { in: ownedBusinessesIds }
      }
    } else {
      filterByUser = {
        business: {
          users: { some: { id: req.user.id } },
        }
      }
    }

    const where = {
      ...filterByUser,
      status: { in: ["PAID", "CANCELLED", "REFUNDED"] }
    };

    const orders = await prisma.order.findMany({
      where,
      include: {
        place: true,
        payments: true,
        user: true,
        employee: true,
        items: {
          include: {
            product: {
              include: { tax: true }
            }
          }
        }
      },
      orderBy: { dateTime: "desc" },
    });

    logInfo('Closed orders retrieved successfully', {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      orderCount: orders.length
    });

    res.status(200).json({ orders });
  } catch (error) {
    logError('Error in getClosedOrders controller', error, {
      userId: req.user?.id,
      email: req.user?.email
    });
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/orders/:orderId
export const getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!req.user) {
      logWarn('Unauthorized getOrderById attempt', {
        orderId,
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        business: {
          users: { some: { id: req.user.id } }
        }
      },
      include: {
        place: true,
        items: {
          include: {
            product: true,
            variations: true,
            discount: true
          }
        },
        payments: true,
        discount: true
      }
    });

    if (!order) {
      logWarn('Order not found', {
        userId: req.user.id,
        email: req.user.email,
        orderId
      });
      return res.status(404).json({ error: "Order not found" });
    }

    logInfo('Order retrieved successfully', {
      userId: req.user.id,
      email: req.user.email,
      orderId,
      orderStatus: order.status,
      itemCount: order.items?.length || 0,
      totalPrice: order.price
    });

    res.status(200).json({ order });
  } catch (error) {
    logError('Error in getOrderById controller', error, {
      userId: req.user?.id,
      email: req.user?.email,
      orderId: req.params?.orderId
    });
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/orders/todaysOrdersStats
export const getTodaysOrdersStats = async (req, res) => {
  try {
    if (!req.user) {
      logWarn('Unauthorized getTodaysOrdersStats attempt', {
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    let filterByUser = {};

    if (req.user.role === "BUSINESS_ADMIN") {
      const ownedBusinesses = await prisma.business.findMany({
        where: { owner: req.user.id },
        select: { id: true }
      })

      const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

      filterByUser = {
        businessId: { in: ownedBusinessesIds }
      }
    } else {
      filterByUser = {
        business: {
          users: { some: { id: req.user.id } },
        }
      }
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const todaysOrdersGrouped = await prisma.order.groupBy({
      by: ["status"],
      where: {
        ...filterByUser,
        dateTime: { gte: todayStart, lte: todayEnd },
        status: { in: ["IN_PROGRESS", "PAID"] },
      },
      _count: { status: true },
    });

    let stats = {
      activeCount: 0,
      finishedCount: 0
    }

    for (const groupedOrder of todaysOrdersGrouped) {
      if (groupedOrder.status === "IN_PROGRESS") {
        stats.activeCount = groupedOrder._count.status;
      }
      else if (groupedOrder.status === "PAID") {
        stats.finishedCount = groupedOrder._count.status;
      }
    }

    logInfo("Today's orders statistics retrieved successfully", {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      activeOrderCount: stats.activeCount,
      finishedOrderCount: stats.finishedCount
    });

    res.status(200).json({ stats });
  } catch (error) {
    logError('Error in getTodaysOrderStats controller', error, {
      userId: req.user?.id,
      email: req.user?.email
    });
    res.status(500).json({ error: "Internal server error" });
  }
}

// GET /api/orders/todaysSales
export const getTodaysSales = async (req, res) => {
  try {
    if (!req.user) {
      logWarn('Unauthorized getTodaysSales attempt', {
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    let filterByUser = {};

    if (req.user.role === "BUSINESS_ADMIN") {
      const ownedBusinesses = await prisma.business.findMany({
        where: { owner: req.user.id },
        select: { id: true }
      })

      const ownedBusinessesIds = ownedBusinesses.map(b => b.id);

      filterByUser = {
        businessId: { in: ownedBusinessesIds }
      }
    } else {
      filterByUser = {
        business: {
          users: { some: { id: req.user.id } },
        }
      }
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const salesResult = await prisma.orderPayment.aggregate({
      _sum: { paymentSum: true },
      where: {
        order: {
          ...filterByUser,
          dateTime: { gte: todayStart, lte: todayEnd },
          status: "PAID",
        }
      },
    });

    const sales = Number(salesResult._sum.paymentSum).toFixed(2) || 0;

    logInfo("Today's sales retrieved successfully", {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      todaysSales: sales
    });

    res.status(200).json({ sales });
  } catch (error) {
    logError('Error in getTodaysSales controller', error, {
      userId: req.user?.id,
      email: req.user?.email
    });
    res.status(500).json({ error: "Internal server error" });
  }
}

// POST /api/orders
// body: { placeId, items[], status?, payment{ paymentType, tip?, total } }
export const createOrder = async (req, res) => {
  try {
    const { placeId, items, status, payment, employeeId } = req.body;

    if (!req.user) {
      logWarn('Unauthorized createOrder attempt', {
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    const userId = req.user.id;
    const businessId = req.user.businessId;

    if (!businessId) {
      logWarn('Order creation failed - user has no business', {
        userId: req.user.id,
        email: req.user.email,
      });
      return res.status(400).json({ error: "User is not assigned to any business" });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      logWarn('Order creation failed - no items provided', {
        userId: req.user.id,
        email: req.user.email,
        businessId
      });
      return res.status(400).json({ error: "Order must contain at least one item" });
    }

    const businessSector = await prisma.business.findUnique({
      where: { id: businessId },
      select: { sector: true }
    })

    let userConnect = {
      user: {
          connect: { id: userId },
        },
        business: {
          connect: { id: businessId },
        },
    }

    if (businessSector.sector === "CATERING") {
      let assignedPlaceId = placeId;

      if (!assignedPlaceId) {
        assignedPlaceId = await findNextFreePlaceId(businessId);
        if (!assignedPlaceId) {
          return res.status(400).json({ error: "No place configured for this business" });
        }
        logInfo('Auto-assigned free place for order', {
          userId: req.user.id,
          email: req.user.email,
          businessId,
          placeId: assignedPlaceId
        });
      }
      // placeData = { placeId: assignedPlaceId };
      userConnect = {
        ...userConnect,
        place: {
          connect: { id: placeId }
        }
      }
    } else {
      userConnect = {
        // user: {
        //   connect: { id: userId },
        // },
        // business: {
        //   connect: { id: businessId },
        // },
        ...userConnect,
        employee: {
          connect: { id: employeeId },
        },
      }
    }


    const total = items.reduce(
      (sum, i) => sum + Number(i.price) * (i.amount ?? 1),
      0
    );

    const effectiveStatus = status || (payment ? "PAID" : "IN_PROGRESS");

    const order = await prisma.order.create({
      data: {
        ...userConnect,
        status: effectiveStatus,
        dateTime: new Date(),
        price: total,
        items: {
          create: items.map((i) => ({
            productId: i.productId,
            amount: i.amount ?? 1,
            price: Number(i.price),
            discountId: i.discountId || null,
            variations: i.productVariationIds?.length
              ? {
                connect: i.productVariationIds.map((vid) => ({ id: vid })),
              }
              : undefined,
          })),
        },
        ...(payment && {
          payments: {
            create: {
              paymentSum: total,
              paymentType: payment.paymentType,
              dateTime: new Date(),
              tip:
                payment.tip != null && payment.tip !== ""
                  ? Number(payment.tip)
                  : null,
              paymentId: payment.paymentId,
            },
          },
        }),
      },
      include: {
        place: true,
        items: { include: { product: true, variations: true } },
        payments: true,
      },
    });

    logInfo('Order created successfully', {
      userId: req.user.id,
      email: req.user.email,
      businessId,
      orderId: order.id,
      placeId: order.placeId,
      status: order.status,
      itemCount: items.length,
      totalPrice: total,
      hasPayment: !!payment,
      paymentType: payment?.paymentType,
      tip: payment?.tip || 0
    });

    res.status(201).json({ order });
  } catch (error) {
    logError('Error in createOrder controller', error, {
      userId: req.user?.id,
      email: req.user?.email,
      businessId: req.user?.businessId
    });
    res.status(500).json({ error: "Internal server error" });
  }
};


// PUT /api/orders/:orderId
export const updateOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!req.user) {
      logWarn('Unauthorized updateOrder attempt', {
        orderId,
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    const existing = await prisma.order.findFirst({
      where: {
        id: orderId,
        business: {
          users: { some: { id: req.user.id } },
        },
      },
    });

    if (!existing) {
      logWarn('Order not found for update', {
        userId: req.user.id,
        email: req.user.email,
        orderId
      });
      return res.status(404).json({ error: "Order not found" });
    }

    if (
      req.body &&
      req.body.status === "CANCELLED" &&
      !req.body.items &&
      !req.body.payment
    ) {
      const cancelled = await prisma.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED" },
      });

      logInfo('Order cancelled', {
        userId: req.user.id,
        email: req.user.email,
        orderId,
        previousStatus: existing.status
      });

      return res.status(200).json({ order: cancelled });
    }

    const { placeId, items, status, payment } = req.body;

    let placeData = {};

    if (existing.sector === "CATERING") {
      placeData = { placeId: placeId || existing.placeId };
    }

    const total = items.reduce(
      (sum, i) => sum + Number(i.price) * (i.amount ?? 1),
      0
    );

    const effectiveStatus =
      status || (payment ? "PAID" : existing.status || "IN_PROGRESS");

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderItem.deleteMany({ where: { orderId } });

      const data = {
        ...placeData,
        status: effectiveStatus,
        price: total,
        dateTime: new Date(),
        items: {
          create: items.map((i) => ({
            productId: i.productId,
            amount: i.amount ?? 1,
            price: Number(i.price),
            discountId: i.discountId || null,
            variations: i.productVariationIds?.length
              ? {
                connect: i.productVariationIds.map((vid) => ({ id: vid })),
              }
              : undefined,
          })),
        },
      };

      if (payment) {
        data.payments = {
          create: {
            paymentSum: total,
            paymentType: payment.paymentType,
            dateTime: new Date(),
            tip:
              payment.tip != null && payment.tip !== ""
                ? Number(payment.tip)
                : null,
          },
        };
      }

      const order = await tx.order.update({
        where: { id: orderId },
        data,
        include: {
          place: true,
          items: { include: { product: true, variations: true } },
          payments: true,
        },
      });

      return order;
    });

    logInfo('Order updated successfully', {
      userId: req.user.id,
      email: req.user.email,
      orderId,
      previousStatus: existing.status,
      newStatus: updated.status,
      itemCount: items.length,
      totalPrice: total,
      hasPayment: !!payment,
      paymentType: payment?.paymentType,
      tip: payment?.tip || 0
    });

    res.status(200).json({ order: updated });
  } catch (error) {
    logError('Error in updateOrder controller', error, {
      userId: req.user?.id,
      email: req.user?.email,
      orderId: req.params?.orderId
    });
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/orders/closed/:orderId
export const refundOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!req.user) {
      logWarn('Unauthorized refundOrder attempt', {
        orderId,
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    const existing = await prisma.order.findFirst({
      where: {
        id: orderId,
        business: {
          users: { some: { id: req.user.id } },
        },
      },
      include: { payments: true },
    });

    if (!existing) {
      logWarn('Order not found for refund', {
        userId: req.user.id,
        email: req.user.email,
        orderId
      });
      return res.status(404).json({ error: "Order not found" });
    }
    if (existing.payments[0]?.paymentType=== "CARD"){
      const cardPayment = existing.payments[0];

      if (cardPayment) {
        try {
          await stripe.refunds.create({
            payment_intent: cardPayment.paymentId,
          });
          logInfo('Stripe refund successful', {
            userId: req.user.id,
            email: req.user.email,
            orderId,
            paymentId: cardPayment.paymentId
          });
        } 
        catch (stripeError) {
          logError('Stripe refund failed', stripeError, {
            userId: req.user.id,
            email: req.user.email,
            orderId,
            paymentId: cardPayment.paymentId
          });
          return res.status(500).json({ error: "Stripe refund failed" });
        }
      }
    }
    
    const refunded = await prisma.order.update({
      where: { id: orderId },
      data: { status: "REFUNDED" },
    });

    logInfo('Order refunded', {
      userId: req.user.id,
      email: req.user.email,
      orderId,
      previousStatus: existing.status,
      orderPrice: existing.price
    });

    return res.status(200).json({ order: refunded });
  } catch (error) {
    logError('Error in refundOrder controller', error, {
      userId: req.user?.id,
      email: req.user?.email,
      orderId: req.params?.orderId
    });
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMyMonthlyTips = async (req, res) => {
  try {
    if (!req.user) {
      logWarn('Unauthorized getMyMonthlyTips attempt', {
        ip: req.ip
      });
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (req.user.role !== "WORKER") {
      logWarn('Forbidden getMyMonthlyTips attempt - not a worker', {
        userId: req.user.id,
        email: req.user.email,
        role: req.user.role
      });
      return res.status(403).json({ error: "Forbidden" });
    }

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const result = await prisma.orderPayment.aggregate({
      where: {
        tip: { not: null },
        dateTime: {
          gte: startOfMonth,
          lt: startOfNextMonth,
        },
        order: {
          userId: req.user.id,
          businessId: req.user.businessId,
        },
      },
      _sum: {
        tip: true,
      },
    });

    const totalTips = result._sum.tip ? Number(result._sum.tip) : 0;

    logInfo('Worker monthly tips retrieved', {
      userId: req.user.id,
      email: req.user.email,
      businessId: req.user.businessId,
      month: startOfMonth.toISOString().slice(0, 7),
      totalTips
    });

    res.status(200).json({
      totalTips,
    });
  } catch (error) {
    logError('Error in getMyMonthlyTips', error, {
      userId: req.user?.id,
      email: req.user?.email
    });
    res.status(500).json({ error: "Internal server error" });
  }
};