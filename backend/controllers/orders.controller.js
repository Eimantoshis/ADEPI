import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();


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

    const where = {
      business: {
        users: { some: { id: req.user.id } },
      },
    };

    if (status) {
      where.status = status;
    }

    const orders = await prisma.order.findMany({
      where,
      include: { place: true },
      orderBy: { dateTime: "desc" },
    });

    res.status(200).json({ orders });
  } catch (error) {
    console.log("Error in getOrders controller", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/orders/closed
export const getClosedOrders = async (req, res) => {
  try {
    const where = {
      business: {
        users: { some: { id: req.user.id } },
      },
      status: "PAID"
    };

    const orders = await prisma.order.findMany({
      where,
      include: { place: true, payments: true },
      orderBy: { dateTime: "desc" },
    });

    res.status(200).json({ orders });
  } catch (error) {
    console.log("Error in getClosedOrders controller", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/orders/:orderId
export const getOrderById = async (req, res) => {
    try {
        const { orderId } = req.params;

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
            return res.status(404).json({ error: "Order not found" });
        }

        res.status(200).json({ order });
    } catch (error) {
        console.log("Error in getOrderById controller", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

// POST /api/orders
// body: { placeId, items[], status?, payment{ paymentType, tip?, total } }
export const createOrder = async (req, res) => {
  try {
    const { placeId, items, status, payment } = req.body;


    const userId = req.user.id;
    const businessId = req.user.businessId;

    if (!placeId) {
      placeId = await findNextFreePlaceId(businessId);
      if (!placeId) {
        return res
          .status(400)
          .json({ error: "No place configured for this business" });
      }
    }

    const total = items.reduce(
      (sum, i) => sum + Number(i.price) * (i.amount ?? 1),
      0
    );

    const effectiveStatus = status || (payment ? "PAID" : "IN_PROGRESS");

    const order = await prisma.order.create({
      data: {
        userId,
        businessId,
        placeId: placeId,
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

    res.status(201).json({ order });
  } catch (error) {
    console.log("Error in createOrder controller", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};


// PUT /api/orders/:orderId
export const updateOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const existing = await prisma.order.findFirst({
      where: {
        id: orderId,
        business: {
          users: { some: { id: req.user.id } },
        },
      },
    });

    if (!existing) {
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
      return res.status(200).json({ order: cancelled });
    }

    const { placeId, items, status, payment } = req.body;


    const total = items.reduce(
      (sum, i) => sum + Number(i.price) * (i.amount ?? 1),
      0
    );

    const effectiveStatus =
      status || (payment ? "PAID" : existing.status || "IN_PROGRESS");

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderItem.deleteMany({ where: { orderId } });

      const data = {
        placeId: placeId || existing.placeId,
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

    res.status(200).json({ order: updated });
  } catch (error) {
    console.log("Error in updateOrder controller", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

// PUT /api/orders/closed/:orderId
export const refundOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const existing = await prisma.order.findFirst({
      where: {
        id: orderId,
        business: {
          users: { some: { id: req.user.id } },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: "Order not found" });
    }

    const refunded = await prisma.order.update({
      where: { id: orderId },
      data: { status: "REFUNDED" },
    });

    return res.status(200).json({ order: refunded });
  } catch (error) {
    console.log("Error in refundOrder controller", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMyMonthlyTips = async (req, res) => {
  try {
    if (req.user.role !== "WORKER") {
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

    res.status(200).json({
      totalTips: result._sum.tip ? Number(result._sum.tip) : 0,
    });
  } catch (error) {
    console.log("Error in getMyMonthlyTips:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
