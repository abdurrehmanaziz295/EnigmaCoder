import { z } from "zod";
import { prisma } from "@/lib/db";
import { protectedProcedure, createTRPCRouter } from "@/trpc/init";

export const upgradeRouter = createTRPCRouter({
  createRequest: protectedProcedure
    .input(z.object({
      email: z.string().email(),
      phoneNumber: z.string().min(5),
      location: z.string().min(2),
    }))
    .mutation(async ({ input, ctx }) => {
      const existing = await prisma.upgradeRequest.findFirst({
        where: {
          userId: ctx.auth.userId,
          status: "PENDING",
        }
      });

      if (existing) {
        throw new Error("You already have a pending upgrade request. Please contact the administrator.");
      }

      const request = await prisma.upgradeRequest.create({
        data: {
          userId: ctx.auth.userId,
          email: input.email,
          phoneNumber: input.phoneNumber,
          location: input.location,
        }
      });

      return request;
    }),
});
