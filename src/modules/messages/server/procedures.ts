import { z } from "zod";
import { TRPCError } from "@trpc/server";

import { prisma } from "@/lib/db";
import { sendCodeAgentEvent } from "@/lib/inngest-send";
import { protectedProcedure, baseProcedure, createTRPCRouter } from "@/trpc/init";
import { consumeCredits } from "@/lib/usage";
import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER,
  getDefaultModelForProvider,
  type AiProvider,
} from "@/modules/projects/constants/ai-models";

export const messagesRouter = createTRPCRouter({
  getMany: baseProcedure
  .input(
      z.object({
        projectId: z.string().min(1, { message: "Project ID is required" }),
      }),
    )
    .query(async ({ input }) => {
      const messages = await prisma.message.findMany({
        where: {
          projectId: input.projectId,
        },
        include: {
          fragment: true,
        },
        orderBy: {
          updatedAt: "asc",
        },
      });

      return messages;
    }),
  create: protectedProcedure
    .input(
      z.object({
        value: z.string()
          .min(1, { message: "Value is required" })
          .max(10000, { message: "Value is too long" }),
        projectId: z.string().min(1, { message: "Project ID is required" }),
        aiProvider: z.enum(AI_PROVIDERS).optional(),
        groqApiKey: z.string().optional(),
        openrouterApiKey: z.string().optional(),
        cerebrasApiKey: z.string().optional(),
        ollamaEndpoint: z.string().optional(),
        model: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      console.log("[messages.create] raw model from frontend:", JSON.stringify(input.model));
      console.log("[messages.create] raw groq key from frontend:", Boolean(input.groqApiKey));
      console.log("[messages.create] raw openrouter key from frontend:", Boolean(input.openrouterApiKey));
      console.log("[messages.create] raw cerebras key from frontend:", Boolean(input.cerebrasApiKey));

      const existingProject = await prisma.project.findUnique({
        where: {
          id: input.projectId,
          userId: ctx.auth.userId,
        },
      });

      if (!existingProject) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      const provider = (input.aiProvider ?? existingProject.aiProvider ?? DEFAULT_AI_PROVIDER) as AiProvider;

      if (input.model || input.groqApiKey || input.openrouterApiKey || input.cerebrasApiKey || input.ollamaEndpoint || input.aiProvider) {
        await prisma.project.update({
          where: {
            id: existingProject.id,
          },
          data: {
            aiProvider: provider,
            defaultModel: input.model || existingProject.defaultModel || getDefaultModelForProvider(provider),
            groqApiKey: input.groqApiKey ?? existingProject.groqApiKey ?? null,
            openrouterApiKey: input.openrouterApiKey ?? existingProject.openrouterApiKey ?? null,
            cerebrasApiKey: input.cerebrasApiKey ?? existingProject.cerebrasApiKey ?? null,
            ollamaEndpoint: provider === "ollama" || provider === "custom" ? input.ollamaEndpoint ?? existingProject.ollamaEndpoint ?? null : null,
          },
        });
      }

      try {
        await consumeCredits(ctx.auth.userId);
      } catch (error) {
        if (error instanceof Error) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Something went wrong" });
        } else {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "You have run out of credits"
          });
        }
      }

      const createdMessage = await prisma.message.create({
        data: {
          projectId: existingProject.id,
          content: input.value,
          role: "USER",
          type: "RESULT",
        },
      });

      await sendCodeAgentEvent({
        value: input.value,
        projectId: input.projectId,
        provider,
        apiKey:
          provider === "groq"
            ? input.groqApiKey ?? existingProject.groqApiKey ?? undefined
            : provider === "cerebras"
            ? input.cerebrasApiKey ?? existingProject.cerebrasApiKey ?? undefined
            : provider === "ollama"
            ? "ollama"
            : provider === "custom"
            ? input.openrouterApiKey ?? existingProject.openrouterApiKey ?? undefined
            : provider === "bluesminds"
            ? input.openrouterApiKey ?? existingProject.openrouterApiKey ?? undefined
            : input.openrouterApiKey ?? existingProject.openrouterApiKey ?? undefined,
        ollamaEndpoint: input.ollamaEndpoint ?? existingProject.ollamaEndpoint ?? undefined,
        model: input.model ?? existingProject.defaultModel,
      });

      return createdMessage;
    }),
});
