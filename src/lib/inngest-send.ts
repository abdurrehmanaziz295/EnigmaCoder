import { TRPCError } from "@trpc/server";

import { prisma } from "@/lib/db";
import { inngest } from "@/inngest/client";

type CodeAgentEvent = {
  value: string;
  projectId: string;
  provider?: "groq" | "openrouter" | "cerebras" | "ollama" | "bluesminds" | "custom";
  groqApiKey?: string;
  apiKey?: string;
  ollamaEndpoint?: string | null;
  model?: string;
};

export async function sendCodeAgentEvent(data: CodeAgentEvent) {
  try {
    const project = await prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
      select: {
        aiProvider: true,
        defaultModel: true,
        groqApiKey: true,
        openrouterApiKey: true,
        cerebrasApiKey: true,
        ollamaEndpoint: true,
      },
    });

    if (!project) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
    }

    await inngest.send({
      name: "code-agent/run",
      data: {
        value: data.value,
        projectId: data.projectId,
        provider: data.provider ?? project.aiProvider,
        apiKey:
          (data.provider ?? project.aiProvider) === "groq"
            ? data.apiKey ?? project.groqApiKey ?? undefined
            : (data.provider ?? project.aiProvider) === "cerebras"
            ? data.apiKey ?? project.cerebrasApiKey ?? undefined
            : (data.provider ?? project.aiProvider) === "ollama"
            ? "ollama"
            : (data.provider ?? project.aiProvider) === "custom"
            ? data.apiKey ?? project.openrouterApiKey ?? undefined
            : (data.provider ?? project.aiProvider) === "bluesminds"
            ? data.apiKey ?? project.openrouterApiKey ?? undefined
            : data.apiKey ?? project.openrouterApiKey ?? undefined,
        ollamaEndpoint: data.ollamaEndpoint ?? project.ollamaEndpoint,
        model: project.defaultModel,
      },
    });
  } catch (error) {
    console.error("[Inngest] Failed to send code-agent/run event:", error);

    const message =
      error instanceof Error ? error.message : "Unknown Inngest error";

    if (message.includes("Event key not found") || message.includes("Event key Not Found") || message.includes("INNGEST_EVENT_KEY")) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message:
          "Inngest is not configured. Please set INNGEST_EVENT_KEY in your .env file or run `npm run dev:all` to start both Next.js and Inngest dev server together.",
      });
    }

    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: `Code generation failed to start: ${message}`,
    });
  }
}
