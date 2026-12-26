import { PrismaClient } from "@/generated/prisma-v4";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { getRuntimeEnv } from "./env";

neonConfig.webSocketConstructor = ws;

const globalForPrisma = globalThis as unknown as {
  prismaV4: PrismaClient | undefined;
};

function createPrismaClient() {
  const connectionString = getRuntimeEnv("DATABASE_URL");
  if (connectionString?.includes("neon.tech")) {
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }

  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prismaV4 ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaV4 = prisma;
}
