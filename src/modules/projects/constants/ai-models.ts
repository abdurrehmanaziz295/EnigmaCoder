export const AI_PROVIDERS = ["groq", "openrouter", "cerebras", "ollama", "bluesminds", "custom"] as const

export type AiProvider = (typeof AI_PROVIDERS)[number]

export type AiModelOption = {
  id: string
  label: string
  provider: AiProvider
  runtimeModelId: string
  free: boolean
  requiresApiKey: boolean
}

export type AiModelGroup = {
  label: string
  options: AiModelOption[]
}

export const DEFAULT_AI_PROVIDER: AiProvider = "groq"
export const DEFAULT_GROQ_MODEL = "llama-3.1-8b-instant"
export const DEFAULT_OPENROUTER_MODEL = "mistralai/devstral-2512"
export const DEFAULT_CEREBRAS_MODEL = "gpt-oss-120b"
export const DEFAULT_OLLAMA_MODEL = "qwen3:1.7b"
export const DEFAULT_BLUESMINDS_MODEL = "gpt-4o-mini"
export const DEFAULT_CUSTOM_MODEL = "qwen2.5-coder:7b"

const GROQ_MODELS: AiModelOption[] = [
  {
    id: "llama-3.1-8b-instant",
    label: "llama-3.1-8b-instant",
    provider: "groq",
    runtimeModelId: "llama-3.1-8b-instant",
    free: true,
    requiresApiKey: true,
  },
  {
    id: "llama-3.3-70b-versatile",
    label: "llama-3.3-70b-versatile",
    provider: "groq",
    runtimeModelId: "llama-3.3-70b-versatile",
    free: true,
    requiresApiKey: true,
  },
]

const CEREBRAS_MODELS: AiModelOption[] = [
  {
    id: "gpt-oss-120b",
    label: "gpt-oss-120b",
    provider: "cerebras",
    runtimeModelId: "gpt-oss-120b",
    free: true,
    requiresApiKey: true,
  },
  {
    id: "zai-glm-4.7",
    label: "zai-glm-4.7",
    provider: "cerebras",
    runtimeModelId: "zai-glm-4.7",
    free: true,
    requiresApiKey: true,
  },
]

const OLLAMA_MODELS_ULTRA_FAST: AiModelOption[] = [
  {
    id: "qwen3:1.7b",
    label: "⚡ Qwen3 1.7B (Ultra Fast)",
    provider: "ollama",
    runtimeModelId: "qwen3:1.7b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "qwen2.5-coder:1.5b",
    label: "⚡ Qwen2.5 Coder 1.5B (Ultra Fast)",
    provider: "ollama",
    runtimeModelId: "qwen2.5-coder:1.5b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "deepseek-coder:1.3b",
    label: "⚡ DeepSeek Coder 1.3B (Ultra Fast)",
    provider: "ollama",
    runtimeModelId: "deepseek-coder:1.3b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "phi4-mini:3.8b",
    label: "⚡ Phi-4 Mini 3.8B (Ultra Fast)",
    provider: "ollama",
    runtimeModelId: "phi4-mini:3.8b",
    free: true,
    requiresApiKey: false,
  },
]

const OLLAMA_MODELS_FAST: AiModelOption[] = [
  {
    id: "qwen2.5-coder:7b",
    label: "🚀 Qwen2.5 Coder 7B (Fast)",
    provider: "ollama",
    runtimeModelId: "qwen2.5-coder:7b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "deepseek-r1:7b",
    label: "🚀 DeepSeek R1 7B (Fast + Smart)",
    provider: "ollama",
    runtimeModelId: "deepseek-r1:7b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "granite3-dense:8b",
    label: "🚀 IBM Granite 3 8B (Fast + Tool Calling)",
    provider: "ollama",
    runtimeModelId: "granite3-dense:8b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "llama3.1:8b",
    label: "🚀 Llama 3.1 8B (Fast)",
    provider: "ollama",
    runtimeModelId: "llama3.1:8b",
    free: true,
    requiresApiKey: false,
  },
]

const OLLAMA_MODELS_POWERFUL: AiModelOption[] = [
  {
    id: "devstral:latest",
    label: "💪 Devstral (Coding Agent Specialist)",
    provider: "ollama",
    runtimeModelId: "devstral:latest",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "qwen2.5-coder:32b",
    label: "💪 Qwen2.5 Coder 32B (Powerful)",
    provider: "ollama",
    runtimeModelId: "qwen2.5-coder:32b",
    free: true,
    requiresApiKey: false,
  },
  {
    id: "deepseek-coder-v2:16b",
    label: "💪 DeepSeek Coder v2 16B (Powerful)",
    provider: "ollama",
    runtimeModelId: "deepseek-coder-v2:16b",
    free: true,
    requiresApiKey: false,
  },
]

const BLUESMINDS_MODELS: AiModelOption[] = [
  {
    id: "gpt-4o-mini",
    label: "gpt-4o-mini",
    provider: "bluesminds",
    runtimeModelId: "gpt-4o-mini",
    free: true,
    requiresApiKey: true,
  },
  {
    id: "gpt-5-nano",
    label: "gpt-5-nano",
    provider: "bluesminds",
    runtimeModelId: "gpt-5-nano",
    free: true,
    requiresApiKey: true,
  },
  {
    id: "gpt-3.5-turbo-0613",
    label: "gpt-3.5-turbo-0613",
    provider: "bluesminds",
    runtimeModelId: "gpt-3.5-turbo-0613",
    free: true,
    requiresApiKey: true,
  },
  {
    id: "qwen2.5",
    label: "qwen2.5",
    provider: "bluesminds",
    runtimeModelId: "qwen2.5",
    free: true,
    requiresApiKey: true,
  },
]

export const AI_MODEL_GROUPS: Record<AiProvider, AiModelGroup[]> = {
  groq: [
    {
      label: "Fast Models",
      options: GROQ_MODELS,
    },
  ],
  openrouter: [
    {
      label: "Free Models",
      options: [
        {
          id: "qwen/qwen-2.5-coder-32b-instruct",
          label: "Qwen2.5 Coder 32B Instruct",
          provider: "openrouter",
          runtimeModelId: "qwen/qwen-2.5-coder-32b-instruct",
          free: true,
          requiresApiKey: true,
        },
        {
          id: "deepseek/deepseek-r1-distill-llama-70b",
          label: "DeepSeek R1 Distill Llama 70B",
          provider: "openrouter",
          runtimeModelId: "deepseek/deepseek-r1-distill-llama-70b",
          free: true,
          requiresApiKey: true,
        },
        {
          id: "mistralai/devstral-2512",
          label: "Devstral 2",
          provider: "openrouter",
          runtimeModelId: "mistralai/devstral-2512",
          free: true,
          requiresApiKey: true,
        },
        {
          id: "meta-llama/llama-3.3-70b-instruct:free",
          label: "Llama 3.3 70B",
          provider: "openrouter",
          runtimeModelId: "meta-llama/llama-3.3-70b-instruct:free",
          free: true,
          requiresApiKey: true,
        },
        {
          id: "google/gemma-3-27b-it",
          label: "Gemma 3 27B",
          provider: "openrouter",
          runtimeModelId: "google/gemma-3-27b-it",
          free: true,
          requiresApiKey: true,
        },
      ],
    },
  ],
  cerebras: [
    {
      label: "Free Models",
      options: CEREBRAS_MODELS,
    },
  ],
  ollama: [
    {
      label: "⚡ Ultra Fast (1-3B) — Any Laptop",
      options: OLLAMA_MODELS_ULTRA_FAST,
    },
    {
      label: "🚀 Fast & Smart (7-8B) — 8GB RAM+",
      options: OLLAMA_MODELS_FAST,
    },
    {
      label: "💪 Powerful (16-32B) — 16GB RAM+",
      options: OLLAMA_MODELS_POWERFUL,
    },
  ],
  bluesminds: [
    {
      label: "Bluesminds Models",
      options: BLUESMINDS_MODELS,
    },
  ],
  custom: [
    {
      label: "Custom OpenAI-compatible endpoint",
      options: [],
    },
  ],
}

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  groq: "Groq",
  openrouter: "OpenRouter",
  cerebras: "Cerebras",
  ollama: "Ollama (Local)",
  bluesminds: "Bluesminds",
  custom: "Custom API",
}

export const getDefaultModelForProvider = (provider: AiProvider) =>
  provider === "groq"
    ? DEFAULT_GROQ_MODEL
    : provider === "cerebras"
      ? DEFAULT_CEREBRAS_MODEL
      : provider === "ollama"
        ? DEFAULT_OLLAMA_MODEL
        : provider === "bluesminds"
          ? DEFAULT_BLUESMINDS_MODEL
          : provider === "custom"
            ? DEFAULT_CUSTOM_MODEL
            : DEFAULT_OPENROUTER_MODEL

export const getModelOption = (provider: AiProvider, modelId: string) =>
  (AI_MODEL_GROUPS[provider] ?? [])
    .flatMap((group) => group.options)
    .find((option) => option.id === modelId)

export const getModelGroupsForProvider = (provider: AiProvider) =>
  AI_MODEL_GROUPS[provider] ?? AI_MODEL_GROUPS[DEFAULT_AI_PROVIDER]

export const getRuntimeModelId = (provider: AiProvider, modelId: string) =>
  getModelOption(provider, modelId)?.runtimeModelId ?? modelId

export const resolveModelForProvider = (
  provider: AiProvider,
  modelId?: string | null,
) =>
  provider === "custom"
    ? modelId?.trim() || getDefaultModelForProvider(provider)
    : getModelOption(provider, modelId ?? "")?.id ?? getDefaultModelForProvider(provider)
