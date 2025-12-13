import { PrismaClient } from "../prisma/generated/index.js";

const prisma = new PrismaClient();




// GET /api/places – gauti visas vietas
export const getPlaces = async (req, res) => {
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

    const places = placesRaw.map((p) => ({
      id: p.id,
      placeName: p.placeName,
      type: p.type,
      isOccupied: p.orders.length > 0,
    }));

    res.status(200).json({ places });
  } catch (error) {
    console.error("Error in getPlaces:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
// GET /api/places/next-free – pirmas laisvas stalas
export const getNextFreePlace = async (req, res) => {
  try {
    const businessId = req.user.businessId;

    const place = await prisma.place.findFirst({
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

    if (!place) {
      return res
        .status(404)
        .json({ error: "No free place found (all are in progress)" });
    }

    res.status(200).json({ place });
  } catch (error) {
    console.error("Error in getNextFreePlace:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
