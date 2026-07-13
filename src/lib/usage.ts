import { auth, currentUser } from "@clerk/nextjs/server";
import { RateLimiterPrisma } from "rate-limiter-flexible";

import { prisma } from "@/lib/db";

const FREE_POINTS = 5;
const PRO_POINTS = 30;
const DURATION = 24 * 60 * 60; // 1 day (daily limits)
const GENERATION_COST = 1;

export async function getUsageTracker() {
  const user = await currentUser();
  // Using Clerk publicMetadata to check premium status. You can toggle this in the Clerk Dashboard.
  const hasProAccess = user?.publicMetadata?.plan === "pro";

  const usageTracker = new RateLimiterPrisma({
    storeClient: prisma,
    tableName: "Usage",
    points: hasProAccess ? PRO_POINTS : FREE_POINTS,
    duration: DURATION,
  });

  return usageTracker;
};

export async function consumeCredits(userId?: string | null) {
  const resolvedUserId = userId ?? (await auth()).userId;

  if (!resolvedUserId) {
    throw new Error("User not authenticated");
  }

  const usageTracker = await getUsageTracker();
  const result = await usageTracker.consume(resolvedUserId, GENERATION_COST);
  return result;
};

export async function getUsageStatus() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("User not authenticated");
  }

  const usageTracker = await getUsageTracker();
  const result = await usageTracker.get(userId);
  return result;
};
