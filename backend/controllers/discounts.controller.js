import prisma from "../db.js";

export const getDiscounts = async (req, res) => {
  try {
    // Build where clause based on user role
    let whereClause = {};
    
    if (req.user.role === 'MANAGER' || req.user.role === 'WORKER') {
      // Managers and workers can only see discounts for their business
      whereClause = {
        businessId: req.user.businessId
      };
    } else if (req.user.role === 'BUSINESS_ADMIN') {
      // Business admins can see discounts for businesses they own
      whereClause = {
        business: {
          owner: req.user.id
        }
      };
    }

    const discounts = await prisma.discount.findMany({
      where: whereClause,
      include: {
        products: true,
        business: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        startDate: 'desc'
      }
    });

    res.status(200).json({ discounts });
  } 
  catch (error) {
    console.log("Error in getDiscounts", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};


export const getDiscountById = async (req, res) => {
  try {
    const { discountId } = req.params;

    let whereClause = { id: discountId };
    
    if (req.user.role === 'MANAGER' || req.user.role === 'WORKER') {
      // Managers and workers can only access discounts for their business
      whereClause.businessId = req.user.businessId;
    } else if (req.user.role === 'BUSINESS_ADMIN') {
      // Business admins can access discounts for businesses they own
      whereClause.business = {
        owner: req.user.id
      };
    }

    const discount = await prisma.discount.findFirst({
      where: whereClause,
      include: {
        products: true,
        business: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!discount) {
      return res.status(404).json({ error: "Discount not found or access denied" });
    }

    res.status(200).json({ discount });
  } 
  catch (error) {
    console.log("Error in getDiscountById", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};


export const createDiscount = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      percentDiscount,
      amount,
      individualItemDiscount,
      productId,
      businessId // Accept businessId from request body
    } = req.body;

    if (!startDate || isNaN(Date.parse(startDate))) {
      return res.status(400).json({ error: "Invalid start date" });
    }

    if (endDate && isNaN(Date.parse(endDate))) {
      return res.status(400).json({ error: "Invalid end date" });
    }

    if (typeof percentDiscount !== "boolean") {
      return res.status(400).json({ error: "percentDiscount must be boolean" });
    }

    if (!amount || isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: "Invalid discount amount" });
    }

    if (typeof individualItemDiscount !== "boolean") {
      return res.status(400).json({ error: "individualItemDiscount must be boolean" });
    }

    // Determine which businessId to use
    let targetBusinessId;
    
    if (req.user.role === 'MANAGER' || req.user.role === 'WORKER') {
      // Managers/workers can only create for their business
      targetBusinessId = req.user.businessId;
    } else if (req.user.role === 'BUSINESS_ADMIN') {
      // Business admins must specify a businessId they own
      if (!businessId) {
        return res.status(400).json({ error: "businessId is required" });
      }
      
      const business = await prisma.business.findFirst({
        where: {
          id: businessId,
          owner: req.user.id
        }
      });
      
      if (!business) {
        return res.status(403).json({ error: "You don't have access to this business" });
      }
      
      targetBusinessId = businessId;
    } 

    const discount = await prisma.$transaction(async (tx) => {
      return await tx.discount.create({
        data: {
          startDate: new Date(startDate),
          endDate: endDate ? new Date(endDate) : null,
          percentDiscount,
          amount,
          individualItemDiscount,
          businessId: targetBusinessId,
          ...(productId && individualItemDiscount && {
            products: {
              connect: { id: productId }
            }
          })
        }
      });
    });

    res.status(201).json({ discount });
  } 
  catch (error) {
    console.log("Error in createDiscount", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
  

export const updateDiscount = async (req, res) => {
  try {
    const { discountId } = req.params;
    const {
      startDate,
      endDate,
      percentDiscount,
      amount,
      individualItemDiscount,
      productId
    } = req.body;

    // Build where clause based on user role
    let whereClause = { id: discountId };
    
    if (req.user.role === 'MANAGER' || req.user.role === 'WORKER') {
      whereClause.businessId = req.user.businessId;
    } else if (req.user.role === 'BUSINESS_ADMIN') {
      whereClause.business = {
        owner: req.user.id
      };
    }

    const discount = await prisma.discount.findFirst({
      where: whereClause
    });

    if (!discount) {
      return res.status(404).json({ error: "Discount not found or access denied" });
    }

    if (startDate && isNaN(Date.parse(startDate))) {
      return res.status(400).json({ error: "Invalid start date" });
    }

    if (endDate && isNaN(Date.parse(endDate))) {
      return res.status(400).json({ error: "Invalid end date" });
    }

    const updatedDiscount = await prisma.$transaction(async (tx) => {
      return await tx.discount.update({
        where: { id: discountId },
        data: {
          startDate: startDate ? new Date(startDate) : discount.startDate,
          endDate: endDate ? new Date(endDate) : discount.endDate,
          percentDiscount: percentDiscount ?? discount.percentDiscount,
          amount: amount ?? discount.amount,
          individualItemDiscount:
            individualItemDiscount ?? discount.individualItemDiscount,
          ...(productId && individualItemDiscount && {
            products: {
              set: productId ? [{ id: productId }] : []
            }
          })
        }
      });
    });

    res.status(200).json({ discount: updatedDiscount });
  } 
  catch (error) {
    console.log("Error in updateDiscount", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
  
export const deleteDiscount = async (req, res) => {
  try {
    const { discountId } = req.params;

    let whereClause = { id: discountId };
    
    if (req.user.role === 'MANAGER' || req.user.role === 'WORKER') {
      whereClause.businessId = req.user.businessId;
    } else if (req.user.role === 'BUSINESS_ADMIN') {
      whereClause.business = {
        owner: req.user.id
      };
    }

    const discount = await prisma.discount.findFirst({
      where: whereClause
    });

    if (!discount) {
      return res.status(404).json({ error: "Discount not found or access denied" });
    }

    const discountInUse = await prisma.order.findFirst({
      where: { discountId },
      select: { id: true }
    });

    if (discountInUse) {
      return res.status(409).json({ error: "Discount is in use" });
    }

    await prisma.$transaction(async (tx) => {
      await tx.discount.delete({
        where: { id: discountId }
      });
    });

    res.status(200).json({ message: "Discount deleted successfully" });
  } 
  catch (error) {
    console.log("Error in deleteDiscount", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
  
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
};
