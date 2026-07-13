"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { BotIcon, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";

import { useLocalStorage } from "@/hooks/use-local-storage";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AI_PROVIDERS,
  AI_MODEL_GROUPS,
  AI_PROVIDER_LABELS,
  DEFAULT_AI_PROVIDER,
  getDefaultModelForProvider,
  resolveModelForProvider,
  type AiProvider,
} from "@/modules/projects/constants/ai-models";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string;
  initialProvider?: AiProvider | null;
  initialGroqApiKey?: string | null;
  initialOpenRouterApiKey?: string | null;
  initialCerebrasApiKey?: string | null;
  initialOllamaEndpoint?: string | null;
  initialModel?: string | null;
}

export const AiSettings = ({
  open,
  onOpenChange,
  projectId,
  initialProvider,
  initialGroqApiKey,
  initialOpenRouterApiKey,
  initialCerebrasApiKey,
  initialOllamaEndpoint,
  initialModel,
}: Props) => {
  const trpc = useTRPC();
  const [provider, setProvider] = useLocalStorage<AiProvider>(
    "selected_ai_provider",
    ("custom" as AiProvider),
  );
  const [openrouterApiKey, setOpenrouterApiKey] = useLocalStorage(
    "openrouter_api_key",
    "",
  );
  const [groqApiKey, setGroqApiKey] = useLocalStorage(
    "groq_api_key",
    "",
  );
  const [cerebrasApiKey, setCerebrasApiKey] = useLocalStorage(
    "cerebras_api_key",
    "",
  );
  const [ollamaEndpoint, setOllamaEndpoint] = useLocalStorage(
    "ollama_endpoint",
    "http://localhost:11434/v1",
  );
  const [customBaseUrl, setCustomBaseUrl] = useLocalStorage(
    "custom_api_base_url",
    "https://api.bluesminds.com/v1",
  );
  const [customApiKey, setCustomApiKey] = useLocalStorage(
    "custom_api_key",
    "",
  );
  const [selectedModel, setSelectedModel] = useLocalStorage(
    "selected_ai_model",
    "gpt-4o-mini",
  );
  const saveProjectSettings = useMutation(
    trpc.projects.updateSettings.mutationOptions({
      onSuccess: () => {
        toast.success("Settings saved");
        onOpenChange(false);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );
  const [token, setToken] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [status, setStatus] = useState<"idle" | "connected" | "invalid">("idle");
  const hasHydratedRef = useRef(false);
  const safeProvider = AI_PROVIDERS.includes(provider) ? provider : DEFAULT_AI_PROVIDER;

  useEffect(() => {
    if (!open) {
      hasHydratedRef.current = false;
      return;
    }

    if (hasHydratedRef.current) {
      return;
    }

    const legacyKeys = [
      "selected_modelscope_model",
      "selected_modelscope_provider",
      "modelscope_api_key",
      "modelscopeApiKey",
      "groq_api_key",
    ];

    for (const key of legacyKeys) {
      window.localStorage.removeItem(key);
    }

    const nextProvider =
      initialProvider && AI_PROVIDERS.includes(initialProvider)
        ? initialProvider
        : safeProvider;
    setProvider(nextProvider);
    setSelectedModel(initialModel ?? getDefaultModelForProvider(nextProvider));
    setOllamaEndpoint(initialOllamaEndpoint ?? ollamaEndpoint ?? "http://localhost:11434/v1");
    setCustomBaseUrl(initialOllamaEndpoint ?? customBaseUrl ?? "http://localhost:11434/v1");
    setToken(
      nextProvider === "groq"
        ? initialGroqApiKey ?? groqApiKey ?? ""
        : nextProvider === "cerebras"
        ? initialCerebrasApiKey ?? cerebrasApiKey ?? ""
        : nextProvider === "ollama"
        ? "ollama"
        : nextProvider === "custom"
        ? initialOpenRouterApiKey ?? customApiKey ?? ""
        : nextProvider === "openrouter"
        ? initialOpenRouterApiKey ?? openrouterApiKey ?? ""
        : nextProvider === "bluesminds"
        ? initialOpenRouterApiKey ?? openrouterApiKey ?? ""
        : "",
    );
    hasHydratedRef.current = true;
  }, [
    cerebrasApiKey,
    initialCerebrasApiKey,
    initialGroqApiKey,
    initialOllamaEndpoint,
    ollamaEndpoint,
    initialModel,
    initialOpenRouterApiKey,
    initialProvider,
    open,
    openrouterApiKey,
    groqApiKey,
    safeProvider,
    customApiKey,
    customBaseUrl,
    setProvider,
    setSelectedModel,
    setCustomBaseUrl,
    setOllamaEndpoint,
  ]);

  const apiKeyLabel =
    provider === "custom" ? "Custom API" : AI_PROVIDER_LABELS[safeProvider] ?? "API";
  const modelGroups = AI_MODEL_GROUPS[safeProvider];

  const handleValidate = async () => {
    if (provider === "ollama") {
      setIsValidating(true);
      setStatus("idle");
      try {
        const trimmedEndpoint = ollamaEndpoint.trim().replace(/\/$/, "");
        const endpoint = trimmedEndpoint.endsWith("/models")
          ? trimmedEndpoint
          : `${trimmedEndpoint}/models`;
        console.log("[Ollama] Testing endpoint:", endpoint);

        const response = await fetch("/api/validate", {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            url: endpoint,
          }),
        });

        const validationResult = await response.json();
        console.log("[Ollama] Validation result:", validationResult);

        if (response.ok && validationResult.ok) {
          setStatus("connected");
          toast.success("Ollama connection verified");
        } else {
          setStatus("invalid");
          toast.error(
            `Ollama error: ${validationResult.status ?? validationResult.error ?? response.status} ${
              validationResult.statusText ?? ""
            }`,
          );
        }
      } catch (error) {
        console.error("[Ollama] Error:", error);
        setStatus("invalid");
        toast.error(`Failed to connect to Ollama: ${error instanceof Error ? error.message : "Unknown error"}`);
      } finally {
        setIsValidating(false);
      }
      return;
    }

    const currentToken = token.trim();
    if (provider !== "custom" && provider !== "bluesminds" && !currentToken) {
      toast.error("Please enter an API token");
      return;
    }

    setIsValidating(true);
    setStatus("idle");

    try {
      if (provider === "custom") {
          const rawUrl = customBaseUrl.trim() || "http://localhost:11434/v1";
          const trimmedUrl = rawUrl.replace(/\/$/, "");
          const url = trimmedUrl.endsWith("/models")
            ? trimmedUrl
            : `${trimmedUrl}/models`;

          try {
            // First attempt: common Authorization: Bearer header
            const authHeaders = {
              ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
            };

            const response = await fetch("/api/validate", {
              method: "POST",
              headers: {
                "content-type": "application/json",
              },
              body: JSON.stringify({ url, headers: authHeaders }),
            });

            const validationResult = await response.json();
            console.log("Custom API validation result (auth):", validationResult);

            if (response.ok && validationResult.ok && (validationResult.body?.data || validationResult.body?.models)) {
              setStatus("connected");
              toast.success("Custom endpoint validated successfully");
              setIsValidating(false);
              return;
            }

            // If auth attempt returned 401 or didn't include models, try common API-key header fallback
            if (response.status === 401 || (currentToken && !(validationResult.body?.data || validationResult.body?.models))) {
              const apiKeyHeaders = {
                ...(currentToken ? { "x-api-key": currentToken } : {}),
              };

              const response2 = await fetch("/api/validate", {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                },
                body: JSON.stringify({ url, headers: apiKeyHeaders }),
              });

              const validationResult2 = await response2.json();
              console.log("Custom API validation result (x-api-key):", validationResult2);

              if (response2.ok && validationResult2.ok && (validationResult2.body?.data || validationResult2.body?.models)) {
                setStatus("connected");
                toast.success("Custom endpoint validated successfully (x-api-key)");
              } else {
                setStatus("invalid");
                toast.error(
                  `Invalid response: ${validationResult2.status ?? validationResult2.error ?? response2.status} ${
                    validationResult2.statusText ?? ""
                  }`,
                );
              }

              setIsValidating(false);
              return;
            }

            setStatus("invalid");
            toast.error(
              `Invalid response: ${validationResult.status ?? validationResult.error ?? response.status} ${
                validationResult.statusText ?? ""
              }`,
            );
          } catch (error) {
            console.error("Validation error:", error);
            setStatus("invalid");
            toast.error(`Connection error: ${error instanceof Error ? error.message : "Unknown error"}`);
          } finally {
            setIsValidating(false);
          }

          return;
      }

      const baseUrl =
        provider === "groq"
          ? "https://api.groq.com/openai/v1"
          : provider === "cerebras"
          ? "https://api.cerebras.ai/v1"
          : provider === "bluesminds"
            ? "https://api.bluesminds.com/v1"
            : "https://openrouter.ai/api/v1";
      const url =
        provider === "groq"
          ? `${baseUrl}/models`
          : provider === "cerebras"
          ? `${baseUrl}/models`
          : `${baseUrl}/auth/key`;

      const response = await fetch(url, {
        headers:
          provider === "groq"
            ? { Authorization: `Bearer ${currentToken}` }
            : provider === "cerebras"
            ? { Authorization: `Bearer ${currentToken}` }
            : provider === "bluesminds"
            ? { Authorization: `Bearer ${currentToken}` }
            : { Authorization: `Bearer ${currentToken}` },
      });

      if (response.ok) {
        setStatus("connected");
        toast.success("API token validated successfully");
      } else {
        setStatus("invalid");
        toast.error("Invalid API token");
      }
    } catch {
      setStatus("invalid");
      toast.error("Failed to validate API token");
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = () => {
    const currentToken = token.trim();
    if (provider !== "ollama" && provider !== "custom") {
      if (!currentToken) {
        toast.error("API token is required");
        return;
      }
    }

    setProvider(provider);
    setSelectedModel(resolveModelForProvider(provider, selectedModel));

    if (provider === "groq") {
      setGroqApiKey(currentToken);
      setOpenrouterApiKey("");
      setCerebrasApiKey("");
      setCustomApiKey("");
    } else if (provider === "cerebras") {
      setCerebrasApiKey(currentToken);
      setOpenrouterApiKey("");
      setGroqApiKey("");
      setCustomApiKey("");
    } else if (provider === "custom") {
      setCustomApiKey(currentToken);
      setCustomBaseUrl(customBaseUrl.trim() || "http://localhost:11434/v1");
      setOpenrouterApiKey("");
      setCerebrasApiKey("");
      setGroqApiKey("");
    } else if (provider === "bluesminds") {
      setOpenrouterApiKey(currentToken);
      setCustomApiKey("");
      setCerebrasApiKey("");
      setGroqApiKey("");
    } else {
      setOpenrouterApiKey(currentToken);
      setCustomApiKey("");
      setGroqApiKey("");
      setCerebrasApiKey(provider === "openrouter" ? currentToken : "");
    }

    if (projectId) {
      saveProjectSettings.mutate({
        projectId,
        defaultModel: resolveModelForProvider(provider, selectedModel),
        groqApiKey: provider === "groq" ? token.trim() : null,
        openrouterApiKey:
          provider === "openrouter" || provider === "bluesminds" || provider === "custom"
            ? token.trim()
            : null,
        cerebrasApiKey: provider === "cerebras" ? token.trim() : null,
        ollamaEndpoint: provider === "ollama" ? ollamaEndpoint : provider === "custom" ? customBaseUrl.trim() : null,
        aiProvider: provider,
      });
      return;
    }

    toast.success("Settings saved");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BotIcon className="size-5" />
            AI Setup
          </DialogTitle>
          <DialogDescription>
            Choose a provider, paste your token, and pick a fast model.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Platform</Label>
              <Select
                value={safeProvider}
                onValueChange={(value) => {
                  const nextProvider = AI_PROVIDERS.includes(value as AiProvider)
                    ? (value as AiProvider)
                    : DEFAULT_AI_PROVIDER;
                  setProvider(nextProvider);
                  setSelectedModel(getDefaultModelForProvider(nextProvider));
                  setToken(
                    nextProvider === "groq"
                      ? groqApiKey
                      : nextProvider === "cerebras"
                      ? cerebrasApiKey
                      : nextProvider === "custom"
                      ? customApiKey
                      : nextProvider === "bluesminds"
                      ? openrouterApiKey
                      : openrouterApiKey,
                  );
                  setStatus("idle");
                }}
              >
              <SelectTrigger>
                <SelectValue placeholder="Select Provider" />
              </SelectTrigger>
                <SelectContent>
                <SelectItem value="groq">Groq</SelectItem>
                <SelectItem value="openrouter">OpenRouter</SelectItem>
                <SelectItem value="cerebras">Cerebras</SelectItem>
                <SelectItem value="bluesminds">Bluesminds</SelectItem>
                <SelectItem value="ollama">Ollama (Local)</SelectItem>
                <SelectItem value="custom">Custom API</SelectItem>
              </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label>
                  {provider === "ollama"
                    ? "Ollama API Endpoint"
                    : provider === "custom"
                    ? "Custom API Key"
                    : `${apiKeyLabel} API Token`}
                </Label>
                {status === "connected" && (
                  <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/20">
                    <CheckCircle2 className="size-3 mr-1" />
                    Connected
                  </Badge>
                )}
                {status === "invalid" && (
                  <Badge variant="destructive" className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20">
                    <XCircle className="size-3 mr-1" />
                    Invalid
                  </Badge>
                )}
              </div>
              <div className="flex gap-2">
                {provider === "ollama" ? (
                  <Input
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={ollamaEndpoint}
                    onChange={(e) => {
                      setOllamaEndpoint(e.target.value);
                      setStatus("idle");
                    }}
                    placeholder="http://localhost:11434/v1"
                    className="flex-1"
                  />
                ) : provider === "custom" ? (
                  <div className="flex flex-1 flex-col gap-2">
                    <Input
                      type="password"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      value={token}
                      onChange={(e) => {
                        setToken(e.target.value);
                        setStatus("idle");
                      }}
                      placeholder="API key (optional)"
                      className="flex-1"
                    />
                    <Input
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      value={customBaseUrl}
                      onChange={(e) => {
                        setCustomBaseUrl(e.target.value);
                        setStatus("idle");
                      }}
                      placeholder="https://your-endpoint/v1"
                      className="flex-1"
                    />
                  </div>
                ) : (
                  <Input
                    type="password"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={token}
                    onChange={(e) => {
                      setToken(e.target.value);
                      setStatus("idle");
                    }}
                    placeholder={
                      provider === "groq"
                        ? "gsk_..."
                        : provider === "cerebras"
                        ? "Paste your Cerebras token"
                        : "sk-or-v1-..."
                    }
                    className="flex-1"
                  />
                )}
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleValidate}
                  disabled={isValidating || (provider !== "ollama" && provider !== "custom" && !token.trim())}
                >
                  {isValidating && <Loader2 className="size-4 mr-2 animate-spin" />}
                  Validate
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Model Selection</Label>
            {provider === "custom" ? (
              <Input
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                placeholder="qwen2.5-coder:7b"
              />
            ) : (
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Model" />
                </SelectTrigger>
                <SelectContent>
                  {modelGroups.map((group, groupIndex) => (
                    <div key={group.label}>
                      <SelectGroup>
                        <SelectLabel>{group.label}</SelectLabel>
                        {group.options.map((model) => (
                          <SelectItem key={model.id} value={model.id}>
                            {model.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                      {groupIndex < modelGroups.length - 1 && <SelectSeparator />}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            )}
            {provider === "custom" && (
              <div className="rounded-xl border border-slate-700 bg-slate-950/80 p-3 text-sm text-slate-200">
                <div className="mb-2 font-semibold">Notebook code</div>
                <div className="mb-2">Paste this notebook code into Colab/Kaggle and run it.</div>
                <div className="overflow-x-auto rounded bg-slate-900 p-3 text-xs leading-5 text-slate-100 shadow-inner max-h-[320px]">
                  <pre className="whitespace-pre-wrap font-mono">
{`# Cell 1: Install dependencies
!pip install -q fastapi uvicorn transformers accelerate sentencepiece bitsandbytes torch

# Cell 2: Enter your model details
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline
import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
import time
import threading
import uvicorn

MODEL_NAME = input("Enter the Hugging Face or Ollama-style model name (example: Qwen/Qwen2.5-Coder-7B-Instruct or qwen2.5-coder:7b): ").strip()
PORT = input("Enter port (default 8000): ").strip() or '8000'
API_KEY = input("Enter API key (optional, press Enter to skip): ").strip()

app = FastAPI()

tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_NAME,
    torch_dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
    device_map="auto",
    trust_remote_code=True,
)
generator = pipeline("text-generation", model=model, tokenizer=tokenizer, device=0 if torch.cuda.is_available() else -1)

class ChatRequest(BaseModel):
    model: str
    messages: list
    stream: bool = False

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/v1/models")
def models():
    return {"data": [{"id": MODEL_NAME, "object": "model", "owned_by": "local"}]}

@app.post("/v1/chat/completions")
def chat(request: ChatRequest, authorization: str | None = Header(default=None)):
    if API_KEY and authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Invalid API key")
    prompt = "\n".join([msg.get("content", "") for msg in request.messages if isinstance(msg, dict)])
    result = generator(prompt, max_new_tokens=400, do_sample=True, temperature=0.7)
    reply = result[0]["generated_text"][len(prompt):].strip()
    return {
        "id": "chatcmpl-local",
        "object": "chat.completion",
        "created": int(time.time()),
        "model": request.model,
        "choices": [{
            "index": 0,
            "message": {"role": "assistant", "content": reply},
            "finish_reason": "stop",
        }],
        "usage": {
            "prompt_tokens": len(prompt.split()),
            "completion_tokens": len(reply.split()),
            "total_tokens": len(prompt.split()) + len(reply.split()),
        },
    }

print("Starting server...")
thread = threading.Thread(target=lambda: uvicorn.run(app, host="0.0.0.0", port=int(PORT)), daemon=True)
thread.start()
print(f"http://localhost:{PORT}/health")`}
                  </pre>
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Source file: <span className="font-medium">notebooks/custom_openai_compatible_server.ipynb</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
