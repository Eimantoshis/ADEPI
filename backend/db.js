import { PrismaClient } from "./prisma/generated/index.js";
import "dotenv/config";

const prisma = new PrismaClient();
export default prisma;