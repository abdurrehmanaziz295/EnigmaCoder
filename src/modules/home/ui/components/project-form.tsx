"use client";

import { z } from "zod";
import { toast } from "sonner";
import { useState } from "react";
import { useClerk, useAuth } from "@clerk/nextjs";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import TextareaAutosize from "react-textarea-autosize";
import { ArrowUpIcon, Loader2Icon } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Form, FormField } from "@/components/ui/form";
import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  getDefaultModelForProvider,
  resolveModelForProvider,
} from "@/modules/projects/constants/ai-models";

import { PROJECT_TEMPLATES } from "../../constants";

const formSchema = z.object({
  value: z.string()
    .min(1, { message: "Value is required" })
    .max(10000, { message: "Value is too long" }),
})

export const ProjectForm = () => {
  const router = useRouter();
  const trpc = useTRPC();
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const [provider] = useLocalStorage("selected_ai_provider", ("custom" as string));
  const [groqApiKey] = useLocalStorage("groq_api_key", "");
  const [openrouterApiKey] = useLocalStorage("openrouter_api_key", "");
  const [cerebrasApiKey] = useLocalStorage("cerebras_api_key", "");
  const [customApiKey] = useLocalStorage("custom_api_key", "");
  const [customBaseUrl] = useLocalStorage("custom_api_base_url", "https://api.bluesminds.com/v1");
  const [ollamaEndpoint] = useLocalStorage("ollama_endpoint", "http://localhost:11434/v1");
  const [model] = useLocalStorage("selected_ai_model", getDefaultModelForProvider(provider));
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      value: "",
    },
  });
  
  const createProject = useMutation(trpc.projects.create.mutationOptions({
    onSuccess: (data) => {
      queryClient.invalidateQueries(
        trpc.projects.getMany.queryOptions(),
      );
      queryClient.invalidateQueries(
        trpc.usage.status.queryOptions(),
      );
      router.push(`/projects/${data.id}`);
    },
    onError: (error) => {
      toast.error(error.message);
      
      if (error.data?.code === "UNAUTHORIZED") {
        if (!isSignedIn) {
          clerk.openSignIn();
        } else {
          router.push("/sign-in");
        }
      }

      if (error.data?.code === "TOO_Many_REQUESTS") {
        router.push("/pricing");
      }
    },
  }));
  
  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createProject.mutate({
      value: values.value,
      aiProvider: provider,
      groqApiKey: provider === "groq" ? groqApiKey || undefined : undefined,
      openrouterApiKey:
        provider === "openrouter" || provider === "custom" || provider === "bluesminds"
          ? provider === "custom"
            ? customApiKey || undefined
            : openrouterApiKey || undefined
          : undefined,
      cerebrasApiKey: provider === "cerebras" ? cerebrasApiKey || undefined : undefined,
      ollamaEndpoint: provider === "ollama" ? ollamaEndpoint || undefined : provider === "custom" ? customBaseUrl || undefined : undefined,
      model: resolveModelForProvider(provider, model),
    });
  };

  const onSelect = (value: string) => {
    form.setValue("value", value, {
      shouldDirty: true,
      shouldValidate: true,
      shouldTouch: true,
    });
  };
  
  const [isFocused, setIsFocused] = useState(false);
  const isPending = createProject.isPending;
  const isButtonDisabled = isPending || !form.formState.isValid;

  return (
    <Form {...form}>
      <section className="space-y-6">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className={cn(
            "relative border p-4 pt-1 rounded-xl bg-sidebar dark:bg-sidebar transition-all",
            isFocused && "shadow-xs",
          )}
        >
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <TextareaAutosize
                {...field}
                disabled={isPending}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                minRows={2}
                maxRows={8}
                className="pt-4 resize-none border-none w-full outline-none bg-transparent"
                placeholder="What would you like to build?"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    form.handleSubmit(onSubmit)(e);
                  }
                }}
              />
            )}
          />
          <div className="flex gap-x-2 items-end justify-between pt-2">
          <div className="text-[10px] text-muted-foreground font-mono">
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Enter
            </kbd>
            &nbsp;to send
            <span className="mx-1">•</span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Shift+Enter
            </kbd>
            &nbsp;for new line
          </div>
            <Button
              disabled={isButtonDisabled}
              className={cn(
                "size-8 rounded-full",
                isButtonDisabled && "bg-muted-foreground border"
              )}
            >
              {isPending ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <ArrowUpIcon />
              )}
            </Button>
          </div>
        </form>
        <div className="flex-wrap justify-center gap-2 hidden md:flex max-w-3xl">
          {PROJECT_TEMPLATES.map((template) => (
            <Button 
              key={template.title}
              variant="outline"
              size="sm"
              className="bg-white dark:bg-sidebar"
              onClick={() => onSelect(template.prompt)}
            >
              {template.emoji} {template.title}
            </Button>
          ))}
        </div>
      </section>
    </Form>
  );
};
