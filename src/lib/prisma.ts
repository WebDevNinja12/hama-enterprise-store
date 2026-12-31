import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/** Prefer linked store URLs, then plain DATABASE_URL (use pooled URL on Vercel). */
function resolveDatabaseUrl(): string | undefined {
  return (
    process.env.hamadatabase_DATABASE_URL ||
    process.env.hamadatabase_POSTGRES_URL ||
    process.env.hamadatabase_PRISMA_DATABASE_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.PRISMA_DATABASE_URL ||
    process.env.hamastoredatabase_DATABASE_URL ||
    process.env.hamastoredatabase_POSTGRES_URL ||
    process.env.hamasave_DATABASE_URL ||
    process.env.hamasave_POSTGRES_URL
  );
}

const datasourceUrl = resolveDatabaseUrl();

/**
 * One PrismaClient per serverless isolate.
 * Always cache on globalThis (including production) to avoid connection storms.
 */
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    ...(datasourceUrl ? { datasourceUrl } : {}),
  });

globalForPrisma.prisma = prisma;
