import { PrismaClient } from '../prisma/generated/index.js';

const prisma = new PrismaClient();


export const getDiscounts = async (req, res) => {
  try {
    const discounts = await prisma.discount.findMany({
      where: {
        business: {
          users: { some: { id: req.user.id } }
        }
      },
      include: {
        products: true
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

    const discount = await prisma.discount.findUnique({
      where: { id: discountId },
      include: {
        products: true
      }
    });

    if (!discount) {
      return res.status(404).json({ error: "Discount not found" });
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
        productId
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
  
      const businessId = req.user.businessId;
  
      const discount = await prisma.$transaction(async (tx) => {
        return await tx.discount.create({
          data: {
            startDate: new Date(startDate),
            endDate: endDate ? new Date(endDate) : null,
            percentDiscount,
            amount,
            individualItemDiscount,
            businessId,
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
  
      const discount = await prisma.discount.findUnique({
        where: { id: discountId }
      });
  
      if (!discount) {
        return res.status(404).json({ error: "Discount not found" });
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
  
      const discount = await prisma.discount.findUnique({
        where: { id: discountId }
      });
  
      if (!discount) {
        return res.status(404).json({ error: "Discount not found" });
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
}
