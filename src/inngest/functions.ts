import { z } from "zod";
import { Sandbox } from "@e2b/code-interpreter";
import {
  createAgent,
  createTool,
  createNetwork,
  openai,
  type Tool,
  type Message,
  createState,
} from "@inngest/agent-kit";

import { prisma } from "@/lib/db";
import { FRAGMENT_TITLE_PROMPT, PROMPT, RESPONSE_PROMPT } from "@/prompt";

import { inngest } from "./client";
import { SANDBOX_TIMEOUT } from "./types";
import {
  getSandbox,
  lastAssistantTextMessageContent,
  parseAgentOutput,
} from "./utils";
import {
  AI_MODEL_GROUPS,
  DEFAULT_AI_PROVIDER,
  getDefaultModelForProvider,
  getRuntimeModelId,
  type AiProvider,
} from "@/modules/projects/constants/ai-models";

interface AgentState {
  summary: string;
  files: { [path: string]: string };
}

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const CEREBRAS_BASE_URL = "https://api.cerebras.ai/v1";
const BLUESMINDS_BASE_URL = "https://api.bluesminds.com/v1";
const MAX_MODEL_ATTEMPTS = 4;
const RETRYABLE_PROVIDER_STATUS_CODES = new Set([402, 404, 429]);
const CEREBRAS_RETRY_DELAY_MS = 12_500;

const extractProviderStatusCode = (error: unknown) => {
  const candidates = [
    error && typeof error === "object"
      ? (error as { status?: unknown }).status
      : undefined,
    error && typeof error === "object"
      ? (error as { statusCode?: unknown }).statusCode
      : undefined,
    error && typeof error === "object"
      ? (error as { response?: { status?: unknown } }).response?.status
      : undefined,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }

    if (typeof candidate === "string") {
      const parsed = Number(candidate);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const match = message.match(/\b(402|404|429)\b/);

  return match ? Number(match[1]) : undefined;
};

const createProviderModel = ({
  provider,
  model,
  apiKey,
  ollamaEndpoint,
}: {
  provider: AiProvider;
  model: string;
  apiKey?: string;
  ollamaEndpoint?: string | null;
}) => {
  const baseUrl =
    provider === "cerebras"
      ? CEREBRAS_BASE_URL
      : provider === "ollama"
        ? ollamaEndpoint || "http://localhost:11434/v1"
        : provider === "custom"
          ? ollamaEndpoint || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
          : provider === "bluesminds"
            ? BLUESMINDS_BASE_URL
            : OPENROUTER_BASE_URL;
  const resolvedApiKey =
    provider === "ollama"
      ? "ollama"
      : provider === "openrouter"
        ? apiKey ?? process.env.OPENROUTER_API_KEY ?? undefined
        : provider === "custom"
          ? apiKey ?? process.env.OPENAI_API_KEY ?? undefined
          : provider === "bluesminds"
            ? apiKey ?? process.env.OPENROUTER_API_KEY ?? undefined
            : apiKey;
  const groqBaseUrl = provider === "groq" ? GROQ_BASE_URL : baseUrl;

  console.log("[Inngest] createProviderModel:", {
    provider,
    model,
    baseUrl: groqBaseUrl,
    hasApiKey: !!resolvedApiKey,
  });

  return openai({
    model,
    apiKey: resolvedApiKey,
    baseUrl: groqBaseUrl,
  });
};

const createCodeAgentTools = (sandboxId: string) => [
  createTool({
    name: "terminal",
    description: "Use the terminal to run commands",
    parameters: z.object({
      command: z.string(),
    }),
    handler: async ({ command }) => {
      const buffers = { stdout: "", stderr: "" };

      try {
        const sandbox = await getSandbox(sandboxId);
        const result = await sandbox.commands.run(command, {
          onStdout: (data: string) => {
            buffers.stdout += data;
          },
          onStderr: (data: string) => {
            buffers.stderr += data;
          },
        });
        return result.stdout;
      } catch (error) {
        console.error("[Inngest] terminal tool failed", {
          error,
          command,
          stdout: buffers.stdout,
          stderr: buffers.stderr,
        });
        return `Command failed: ${error} \nstdout: ${buffers.stdout}\nstderr: ${buffers.stderr}`;
      }
    },
  }),
  createTool({
    name: "createOrUpdateFiles",
    description: "Create or update files in the sandbox",
    parameters: z.object({
      files: z.array(
        z.object({
          path: z.string(),
          content: z.string(),
        }),
      ),
    }),
    handler: async ({ files }, { network }: Tool.Options<AgentState>) => {
      try {
        const updatedFiles = network.state.data.files || {};
        const sandbox = await getSandbox(sandboxId);
        for (const file of files) {
          await sandbox.files.write(file.path, file.content);
          updatedFiles[file.path] = file.content;
        }

        network.state.data.files = updatedFiles;
        return "Files created successfully";
      } catch (error) {
        console.error("[Inngest] createOrUpdateFiles tool failed", {
          error,
          files,
        });
        return "Error: " + error;
      }
    },
  }),
  createTool({
    name: "readFiles",
    description: "Read files from the sandbox",
    parameters: z.object({
      files: z.array(z.string()),
    }),
    handler: async ({ files }) => {
      try {
        const sandbox = await getSandbox(sandboxId);
        const contents = [];
        for (const file of files) {
          const content = await sandbox.files.read(file);
          contents.push({ path: file, content });
        }
        return JSON.stringify(contents);
      } catch (error) {
        console.error("[Inngest] readFiles tool failed", {
          error,
          files,
        });
        return "Error: " + error;
      }
    },
  }),
];

const createCodeAgent = (
  sandboxId: string,
  provider: AiProvider,
  model: string,
  apiKey: string | undefined,
  ollamaEndpoint: string | null | undefined,
  attemptIndex: number = 0,
) =>
  createAgent<AgentState>({
    name: attemptIndex === 0 ? "code-agent" : `code-agent-${attemptIndex}`,
    description: "An expert coding agent",
    system: PROMPT,
    model: createProviderModel({ provider, model, apiKey, ollamaEndpoint }),
    tools: createCodeAgentTools(sandboxId),
    lifecycle: {
      onResponse: async ({ result, network }) => {
        const lastAssistantMessageText =
          lastAssistantTextMessageContent(result);

        if (lastAssistantMessageText && network) {
          if (lastAssistantMessageText.includes("<task_summary>")) {
            network.state.data.summary = lastAssistantMessageText;
          }
        }

        return result;
      },
    },
  });

const createTextAgent = (
  name: string,
  description: string,
  system: string,
  provider: AiProvider,
  model: string,
  apiKey: string | undefined,
  ollamaEndpoint: string | null | undefined,
) =>
  createAgent({
    name,
    description,
    system,
    model: createProviderModel({ provider, model, apiKey, ollamaEndpoint }),
  });

const runProviderWithFallback = async <T,>({
  label,
  provider,
  selectedModel,
  apiKey: _apiKey,
  ollamaEndpoint: _ollamaEndpoint,
  runner,
}: {
  label: string;
  provider: AiProvider;
  selectedModel: string;
  _apiKey?: string;
  _ollamaEndpoint?: string | null;
  runner: (model: string, attemptIndex: number) => Promise<T>;
}) => {
  const fallbackModels =
    provider === "cerebras"
      ? AI_MODEL_GROUPS.cerebras[0].options
          .map((option) => option.runtimeModelId)
          .filter((candidate) => candidate !== getRuntimeModelId(provider, selectedModel))
      : provider === "groq"
        ? AI_MODEL_GROUPS.groq[0].options
            .map((option) => option.runtimeModelId)
            .filter((candidate) => candidate !== getRuntimeModelId(provider, selectedModel))
      : [];
  const attemptModels = [
    getRuntimeModelId(provider, selectedModel),
    ...fallbackModels,
  ].slice(0, MAX_MODEL_ATTEMPTS);
  let lastError: unknown;

  for (let index = 0; index < attemptModels.length; index += 1) {
    const attemptModel = attemptModels[index];

    console.log(
      `[Inngest] ${label} attempt ${index + 1}/${attemptModels.length} using model:`,
      JSON.stringify(attemptModel),
    );

    try {
      const result = await runner(attemptModel, index);
      return { result, resolvedModel: attemptModel };
    } catch (error) {
      lastError = error;

      const statusCode = extractProviderStatusCode(error);
      const nextModel = attemptModels[index + 1];
      const canRetryWithFallback =
        typeof statusCode === "number" &&
        RETRYABLE_PROVIDER_STATUS_CODES.has(statusCode);

      if (statusCode === 429) {
        console.log(
          `[Inngest] Rate limit hit for ${provider} on ${attemptModel}. Waiting ${CEREBRAS_RETRY_DELAY_MS}ms before retry.`,
        );
        await new Promise((resolve) => setTimeout(resolve, CEREBRAS_RETRY_DELAY_MS));
      }

      if (canRetryWithFallback && nextModel) {
        console.log(
          `[Inngest] Model ${attemptModel} failed with ${statusCode}, trying fallback: ${nextModel}`,
        );
        continue;
      }
      
      if (canRetryWithFallback && !nextModel && statusCode === 429) {
        // If it's a 429 and we have no next model, we can try the same model again
        // since we just waited. Let's push the same model to attemptModels so it loops again
        // or we could just let the outer Inngest system handle it. But Inngest retries are 0.
        // Let's allow it to try up to 3 times for a 429.
        if (index < MAX_MODEL_ATTEMPTS - 1) {
          console.log(`[Inngest] No fallback model available, retrying same model ${attemptModel} after wait.`);
          attemptModels.push(attemptModel);
          continue;
        }
      }

      if (canRetryWithFallback && !nextModel) {
        break;
      }

      console.error(`[Inngest] Unretryable error caught for ${attemptModel}:`, error);
      throw error;
    }
  }

  const exhaustedError = new Error(
    "All available models are currently busy. Please try again in a few minutes.",
  );

  (exhaustedError as Error & { cause?: unknown }).cause = lastError;

  console.error("[Inngest] Exhausted provider model fallback chain", {
    selectedModel,
    attemptModels,
    lastError,
  });

  throw exhaustedError;
};

const runWithProviderFailover = async <T,>({
  label,
  provider,
  selectedModel,
  apiKey,
  ollamaEndpoint,
  runner,
}: {
  label: string;
  provider: AiProvider;
  selectedModel: string;
  apiKey?: string;
  ollamaEndpoint?: string | null;
  runner: (model: string, provider: AiProvider, apiKey?: string, attemptIndex?: number) => Promise<T>;
}) => {
  try {
    return await runProviderWithFallback({
      label,
      provider,
      selectedModel,
      apiKey,
      ollamaEndpoint,
      runner: (model, index) => runner(model, provider, apiKey, index),
    });
  } catch (error) {
    const statusCode = extractProviderStatusCode(error);
    const openRouterKey = process.env.OPENROUTER_API_KEY;

    if (provider === "cerebras" && statusCode === 429 && openRouterKey) {
      console.log(
        `[Inngest] Cerebras quota exhausted. Falling back to OpenRouter for ${label}.`,
      );
      return runProviderWithFallback({
        label: `${label} (openrouter fallback)`,
        provider: "openrouter",
        selectedModel: "mistralai/devstral-2512",
        apiKey: openRouterKey,
        ollamaEndpoint,
        runner: (model, index) => runner(model, "openrouter", openRouterKey, index),
      });
    }

    throw error;
  }
};

export const codeAgentFunction = inngest.createFunction(
  { id: "code-agent", retries: 0, concurrency: 2 },
  { event: "code-agent/run" },
  async ({ event, step }) => {
    console.log(
      "[Inngest] Starting code-agent function with projectId:",
      event.data.projectId,
    );

    const provider = (event.data.provider || DEFAULT_AI_PROVIDER) as AiProvider;
    const apiKey = event.data.apiKey;
    const ollamaEndpoint = event.data.ollamaEndpoint;
    const model = event.data.model || getDefaultModelForProvider(provider);
    const runtimeModel = getRuntimeModelId(provider, model);

    if (!apiKey && provider !== "ollama" && provider !== "custom") {
      throw new Error(
        provider === "groq"
          ? "No Groq API key provided. Please provide an API key via event.data.apiKey or set GROQ_API_KEY environment variable."
          : provider === "cerebras"
          ? "No Cerebras API key provided. Please provide an API key via event.data.apiKey or set CEREBRAS_API_KEY environment variable."
          : provider === "bluesminds"
          ? "No Bluesminds API key provided. Please provide an API key in your AI settings."
          : "No OpenRouter API key provided. Please provide an API key via event.data.apiKey or set OPENROUTER_API_KEY environment variable.",
      );
    }

    console.log("[Inngest] Using provider:", provider);
    console.log("[Inngest] Using model:", model);
    console.log("[Inngest] API key provided:", !!apiKey);

    const originalFetch = globalThis.fetch.bind(globalThis);
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const requestUrl = typeof input === "string" ? input : input.toString();

      if (
        requestUrl.startsWith(CEREBRAS_BASE_URL) ||
        requestUrl.startsWith(OPENROUTER_BASE_URL) ||
        requestUrl.startsWith(BLUESMINDS_BASE_URL) ||
        (ollamaEndpoint && requestUrl.startsWith(ollamaEndpoint))
      ) {
        let requestBodyText = "";

        if (typeof init?.body === "string") {
          requestBodyText = init.body;
        } else if (init?.body instanceof Uint8Array) {
          requestBodyText = new TextDecoder().decode(init.body);
        } else if (input instanceof Request) {
          requestBodyText = await input.clone().text();
        }

        let requestBody: unknown = requestBodyText;

        if (requestBodyText) {
          try {
            requestBody = JSON.parse(requestBodyText);
          } catch {
            // Keep the raw body text when it is not JSON.
          }
        }

        // For Ollama qwen3 models, disable thinking mode for much faster responses
        const isOllamaRequest = ollamaEndpoint && requestUrl.startsWith(ollamaEndpoint);
        if (
          isOllamaRequest &&
          typeof requestBody === "object" &&
          requestBody !== null
        ) {
          const body = requestBody as { model?: string; think?: boolean };
          if (body.model && body.model.startsWith("qwen3")) {
            body.think = false;
            console.log("[Inngest] qwen3 model detected - disabled thinking mode for speed");
            // Rewrite the init body with think:false injected
            if (init) {
              init = { ...init, body: JSON.stringify(body) };
            }
          }
        }

        console.log("[Inngest] Provider request:", {
          url: requestUrl,
          model:
            typeof requestBody === "object" && requestBody !== null
              ? (requestBody as { model?: unknown }).model
              : undefined,
        });
      }

      const response = await originalFetch(input, init);

      if (!response.ok && (requestUrl.includes("bluesminds.com") || requestUrl.includes("openai.com") || requestUrl.includes("groq.com"))) {
        try {
          const clonedResponse = response.clone();
          const responseText = await clonedResponse.text();
          console.error(`[Inngest] LLM API Error [${response.status}] for ${requestUrl}:`, responseText);
        } catch (_e) {
          console.error(`[Inngest] Could not read error response for ${requestUrl}`);
        }
      }

      if (
        (requestUrl.startsWith(GROQ_BASE_URL) ||
          requestUrl.startsWith(CEREBRAS_BASE_URL) ||
          requestUrl.startsWith(OPENROUTER_BASE_URL) ||
          requestUrl.startsWith(BLUESMINDS_BASE_URL) ||
          (ollamaEndpoint && requestUrl.startsWith(ollamaEndpoint))) &&
        !response.ok
      ) {
        const responseBody = await response
          .clone()
          .text()
          .catch(() => "<unable to read response body>");

        console.error("[Inngest] Provider error response:", {
          url: requestUrl,
          status: response.status,
          statusText: response.statusText,
          body: responseBody,
        });
      }

      return response;
    }) as typeof fetch;

    try {
      const sandboxId = await step.run("get-sandbox-id", async () => {
        try {
          console.log("[Inngest] Creating E2B sandbox...");
          const sandbox = await Sandbox.create("vibe-nextjs-test-2");
          await sandbox.setTimeout(SANDBOX_TIMEOUT);
          console.log(
            "[Inngest] Sandbox created successfully:",
            sandbox.sandboxId,
          );
          return sandbox.sandboxId;
        } catch (error) {
          console.error("[Inngest] Failed to create sandbox:", error);
          throw error;
        }
      });

      const projectContext = await step.run("get-project-context", async () => {
        const project = await prisma.project.findUnique({
          where: {
            id: event.data.projectId,
          },
          select: {
            id: true,
            name: true,
            defaultModel: true,
            updatedAt: true,
          },
        });

        if (!project) {
          throw new Error("Project not found");
        }

        const messages = await prisma.message.findMany({
          where: {
            projectId: event.data.projectId,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 8,
        });

        const recentConversation = messages
          .reverse()
          .map((message) => `${message.role}: ${message.content}`)
          .join("\n");

        return [
          `Project: ${project.name}`,
          `Project ID: ${project.id}`,
          `Current model: ${project.defaultModel}`,
          `Last updated: ${project.updatedAt.toISOString()}`,
          recentConversation ? `Recent conversation:\n${recentConversation}` : "Recent conversation: none",
        ].join("\n");
      });

      const createExecutionState = () =>
        createState<AgentState>(
          {
            summary: "",
            files: {},
          },
          {
            messages: [],
          },
        );

      const runCodeAgent = async (
        attemptProvider: AiProvider,
        attemptModel: string,
        attemptApiKey: string | undefined,
        attemptOllamaEndpoint: string | null | undefined,
        attemptIndex: number = 0,
      ) => {
        const attemptState = createExecutionState();
        const codeAgent = createCodeAgent(
          sandboxId,
          attemptProvider,
          attemptModel,
          attemptApiKey,
          attemptOllamaEndpoint,
          attemptIndex,
        );
        const network = createNetwork<AgentState>({
          name: attemptIndex === 0 ? "coding-agent-network" : `coding-agent-network-${attemptIndex}`,
          agents: [codeAgent],
          maxIter: attemptProvider === "cerebras" ? 8 : 15,
          defaultState: attemptState,
          router: async ({ network }) => {
            const summary = network.state.data.summary;

            if (summary) {
              return;
            }

            return codeAgent;
          },
        });

        console.log(
          `[Inngest] About to call network.run with ${attemptProvider} model:`,
          JSON.stringify(attemptModel),
        );

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return network.run(`${projectContext}\n\nUser request:\n${event.data.value}`, {
          state: attemptState,
        } as any);
      };

      console.log("[Inngest] Starting agent network with prompt:", event.data.value);
      console.log("[Inngest] Model string being sent to provider:", JSON.stringify(runtimeModel));
      console.log("[Inngest] API Key exists:", !!apiKey);

      let codeRun: { result: unknown; resolvedModel: string };
      try {
        codeRun = await runWithProviderFailover({
          label: "network.run",
          provider,
          selectedModel: model,
          apiKey,
          ollamaEndpoint,
          runner: async (runtimeModel, _, __, attemptIndex = 0) => {
            return runCodeAgent(
              provider,
              getRuntimeModelId(provider, runtimeModel),
              apiKey,
              ollamaEndpoint,
              attemptIndex
            );
          }
        });
      } catch (error) {
        throw error;
      }

      const result = codeRun.result as { state: { data: AgentState } };
      const resolvedModel = codeRun.resolvedModel;

      console.log("[Inngest] Agent network completed successfully");
      console.log(
        "[Inngest] Network result:",
        JSON.stringify(result).substring(0, 500),
      );
      console.log(
        "[Inngest] Code agent resolved model:",
        JSON.stringify(resolvedModel),
      );

      const fragmentTitleRun = await runWithProviderFailover<{ output: Message[] }>({
        label: "fragment-title-generator.run",
        provider,
        selectedModel: resolvedModel,
        apiKey,
        ollamaEndpoint,
        runner: async (runtimeModel) => {
          const fragmentTitleGenerator = createTextAgent(
            "fragment-title-generator",
            "A fragment title generator",
            FRAGMENT_TITLE_PROMPT,
            provider,
            runtimeModel,
            apiKey,
            ollamaEndpoint,
          );

          return fragmentTitleGenerator.run(result.state.data.summary);
        },
      });

      const responseRun = await runWithProviderFailover<{ output: Message[] }>({
        label: "response-generator.run",
        provider,
        selectedModel: resolvedModel,
        apiKey,
        ollamaEndpoint,
        runner: async (runtimeModel) => {
          const responseGenerator = createTextAgent(
            "response-generator",
            "A response generator",
            RESPONSE_PROMPT,
            provider,
            runtimeModel,
            apiKey,
            ollamaEndpoint,
          );

          return responseGenerator.run(result.state.data.summary);
        },
      });

      const fragmentTitleOutput = fragmentTitleRun.result.output;
      const responseOutput = responseRun.result.output;

      console.log(
        "[Inngest] Fragment title resolved model:",
        JSON.stringify(fragmentTitleRun.resolvedModel),
      );
      console.log(
        "[Inngest] Response generator resolved model:",
        JSON.stringify(responseRun.resolvedModel),
      );

      const isError =
        !result.state.data.summary ||
        Object.keys(result.state.data.files || {}).length === 0;

      const sandboxUrl = await step.run("get-sandbox-url", async () => {
        try {
          console.log("[Inngest] Getting sandbox URL...");
          const sandbox = await getSandbox(sandboxId);
          const host = sandbox.getHost(3000);
          const url = `https://${host}`;
          console.log("[Inngest] Sandbox URL:", url);
          return url;
        } catch (error) {
          console.error("[Inngest] Failed to get sandbox URL:", error);
          throw error;
        }
      });

      await step.run("save-result", async () => {
        try {
          console.log("[Inngest] Saving result to database...");
          if (isError) {
            console.log("[Inngest] Saving error message");
            return await prisma.message.create({
              data: {
                projectId: event.data.projectId,
                content: "Something went wrong. Please try again.",
                role: "ASSISTANT",
                type: "ERROR",
              },
            });
          }

          console.log("[Inngest] Saving successful result");
          return await prisma.message.create({
            data: {
              projectId: event.data.projectId,
              content: parseAgentOutput(responseOutput),
              role: "ASSISTANT",
              type: "RESULT",
              fragment: {
                create: {
                  sandboxUrl: sandboxUrl,
                  title: parseAgentOutput(fragmentTitleOutput),
                  files: result.state.data.files,
                },
              },
            },
          });
        } catch (error) {
          console.error("[Inngest] Failed to save result:", error);
          throw error;
        }
      });

      return {
        url: sandboxUrl,
        title: "Fragment",
        files: result.state.data.files,
        summary: result.state.data.summary,
      };
    } catch (err) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const error = err as any;
        const errorDetails = {
          message: error?.message || "Unknown error",
          cause: error?.cause || undefined,
          stack: error?.stack ? error.stack.split("\n").slice(0, 5) : undefined,
          name: error?.constructor?.name || typeof error,
        };
        console.error("[Inngest] Fatal error during agent generation:", errorDetails);
        await step.run("save-fatal-error", async () => {
          await prisma.message.create({
            data: {
              projectId: event.data.projectId,
              content: `Generation failed: ${error?.message || "Unknown error occurred"}. Please try again later or use a different AI provider.`,
              role: "ASSISTANT",
              type: "ERROR",
            },
          });
        });
        throw error;
      } finally {
        globalThis.fetch = originalFetch;
      }
  },
);
