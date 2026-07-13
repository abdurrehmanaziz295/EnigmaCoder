import { z } from "zod";
import { generateSlug } from "random-word-slugs";

import { prisma } from "@/lib/db";
import { TRPCError } from "@trpc/server";
import { sendCodeAgentEvent } from "@/lib/inngest-send";
import { consumeCredits } from "@/lib/usage";
import { protectedProcedure, createTRPCRouter } from "@/trpc/init";
import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER,
  getDefaultModelForProvider,
  type AiProvider,
} from "../constants/ai-models";

export const projectsRouter = createTRPCRouter({
  getOne: protectedProcedure
    .input(z.object({
      id: z.string().min(1, { message: "Id is required" }),
    }))
    .query(async ({ input, ctx }) => {
      const existingProject = await prisma.project.findUnique({
        where: {
          id: input.id,
          userId: ctx.auth.userId,
        },
      });

      if (!existingProject) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      return existingProject;
    }),
  getMany: protectedProcedure
    .query(async ({ ctx }) => {
      const projects = await prisma.project.findMany({
        where: {
          userId: ctx.auth.userId,
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      return projects;
    }),
  create: protectedProcedure
    .input(
      z.object({
        value: z.string()
          .min(1, { message: "Value is required" })
          .max(10000, { message: "Value is too long" }),
        aiProvider: z.enum(AI_PROVIDERS).default(DEFAULT_AI_PROVIDER),
        groqApiKey: z.string().optional(),
        openrouterApiKey: z.string().optional(),
        cerebrasApiKey: z.string().optional(),
        ollamaEndpoint: z.string().optional(),
        model: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const provider: AiProvider = input.aiProvider;
      console.log("[projects.create] raw model from frontend:", JSON.stringify(input.model));
      console.log("[projects.create] raw provider from frontend:", provider);
      console.log("[projects.create] raw groq key from frontend:", Boolean(input.groqApiKey));
      console.log("[projects.create] raw openrouter key from frontend:", Boolean(input.openrouterApiKey));
      console.log("[projects.create] raw cerebras key from frontend:", Boolean(input.cerebrasApiKey));
      const defaultModel = input.model || getDefaultModelForProvider(provider);

      try {
        await consumeCredits(ctx.auth.userId);
      } catch (error) {
        console.error("consumeCredits error:", error);
        if (error instanceof Error) {
          throw new TRPCError({ code: "BAD_REQUEST", message: error.message || "Something went wrong" });
        } else {
          throw new TRPCError({
            code: "TOO_MANY_REQUESTS",
            message: "You have run out of credits"
          });
        }
      }

      const createdProject = await prisma.project.create({
        data: {
          userId: ctx.auth.userId,
          name: generateSlug(2, {
            format: "kebab",
          }),
          aiProvider: provider,
          defaultModel,
          groqApiKey: input.groqApiKey ?? null,
          openrouterApiKey: input.openrouterApiKey ?? null,
          cerebrasApiKey: input.cerebrasApiKey ?? null,
          ollamaEndpoint: provider === "ollama" || provider === "custom" ? input.ollamaEndpoint ?? null : null,
          messages: {
            create: {
              content: input.value,
              role: "USER",
              type: "RESULT",
            }
          }
        }
      });

      try {
        await sendCodeAgentEvent({
          value: input.value,
          projectId: createdProject.id,
          provider,
          apiKey:
            provider === "groq"
              ? input.groqApiKey
              : provider === "cerebras"
                ? input.cerebrasApiKey
                : provider === "ollama"
                  ? "ollama"
                  : provider === "bluesminds"
                    ? input.openrouterApiKey
                    : input.openrouterApiKey,
          ollamaEndpoint: input.ollamaEndpoint,
          model: defaultModel,
        });
      } catch (error) {
        console.error("[projects.create] failed to dispatch code agent event", error);
      }

      return createdProject;
    }),
  updateSettings: protectedProcedure
    .input(
      z.object({
        projectId: z.string().min(1, { message: "Project ID is required" }),
        defaultModel: z.string().min(1, { message: "Default model is required" }),
        groqApiKey: z.string().optional().nullable(),
        openrouterApiKey: z.string().optional().nullable(),
        cerebrasApiKey: z.string().optional().nullable(),
        ollamaEndpoint: z.string().optional().nullable(),
        aiProvider: z.enum(AI_PROVIDERS),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const existingProject = await prisma.project.findUnique({
        where: {
          id: input.projectId,
          userId: ctx.auth.userId,
        },
      });

      if (!existingProject) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      return prisma.project.update({
        where: {
          id: existingProject.id,
        },
        data: {
          defaultModel: input.defaultModel,
          groqApiKey: input.groqApiKey,
          openrouterApiKey: input.openrouterApiKey,
          cerebrasApiKey: input.cerebrasApiKey,
          ollamaEndpoint: input.ollamaEndpoint,
          aiProvider: input.aiProvider,
        },
      });
    }),
});
