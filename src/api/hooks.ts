import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "./client";

export const useAuthStatus = () =>
  useQuery({
    queryKey: ["auth", "status"],
    queryFn: async () => {
      const res = await api.get("/auth/status");
      return res.data;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const useProfile = () =>
  useQuery({
    queryKey: ["relationship", "profile"],
    queryFn: async () => {
      const res = await api.get("/relationship/profile");
      return res.data;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

export const useAdvanceRelationship = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { target_level: string; reason?: string }) => {
      const res = await api.post("/relationship/advance", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["relationship", "profile"] });
      qc.invalidateQueries({ queryKey: ["relationship", "events"] });
    },
  });
};

export const useEvents = () =>
  useQuery({
    queryKey: ["relationship", "events"],
    queryFn: async () => {
      const res = await api.get("/relationship/events");
      return res.data;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

export const useMemoryStats = () =>
  useQuery({
    queryKey: ["memory", "stats"],
    queryFn: async () => {
      const res = await api.get("/memory/stats");
      return res.data;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });

export const useMemories = () =>
  useQuery({
    queryKey: ["memory", "list"],
    queryFn: async () => {
      const res = await api.get("/memory");
      return res.data;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

export const useConversations = () =>
  useQuery({
    queryKey: ["chat", "conversations"],
    queryFn: async () => {
      const res = await api.get("/chat/conversations");
      return res.data;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

export const useMessages = (conversationId?: string) =>
  useQuery({
    queryKey: ["chat", "messages", conversationId],
    queryFn: async () => {
      if (!conversationId) return [];
      const res = await api.get(`/chat/conversations/${conversationId}/messages`);
      return res.data;
    },
    enabled: !!conversationId,
    refetchOnWindowFocus: false,
  });

export const useCreateConversation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (title?: string) => {
      const res = await api.post("/chat/conversations", { title });
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["chat", "conversations"] }),
  });
};

export const useSendMessage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { message: string; conversation_id?: string }) => {
      const res = await api.post("/chat/message", payload);
      return res.data;
    },
    onSuccess: (data) => {
      const convId = data?.conversation_id;
      // Add a short delay before refreshing messages to simulate a more natural reply cadence
      setTimeout(() => {
        qc.invalidateQueries({ queryKey: ["chat", "messages", convId] });
      }, 1200);
    },
  });
};

export const useSendMessageStream = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      message: string;
      conversation_id?: string;
      onChunk?: (partial: string) => void;
    }) => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${api.defaults.baseURL}/chat/message/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok || !res.body) {
        throw new Error("Failed to stream message");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const parts = chunk.split("\n\n").filter(Boolean);
        for (const part of parts) {
          if (!part.startsWith("data:")) continue;
          const data = part.replace(/^data:\s*/, "");
          if (data === "[DONE]") {
            reader.cancel().catch(() => {});
            break;
          }
          if (data.startsWith("[ERROR]")) {
            throw new Error(data.replace("[ERROR]", "").trim());
          }
          accumulated += data;
          if (payload.onChunk) payload.onChunk(accumulated);
        }
      }

      return { content: accumulated };
    },
    onSettled: (_data, _err, variables) => {
      const convId = variables?.conversation_id;
      if (convId) {
        qc.invalidateQueries({ queryKey: ["chat", "messages", convId] });
      }
      qc.invalidateQueries({ queryKey: ["relationship", "profile"] });
    },
  });
};

// Admin settings
export const useAdminSettings = () =>
  useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () => {
      const res = await api.get("/admin/settings");
      return res.data || {};
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

export const useUpdateAdminSettings = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      welcome_message?: string;
      fact_extraction_prompt?: string;
      cors_origins?: string[];
      app_env?: string;
      api_prefix?: string;
      llm_provider?: string;
      openai_model?: string;
      openai_embedding_model?: string;
      gemini_model?: string;
      gemini_embedding_model?: string;
      qwen_model?: string;
      qwen_api_url?: string;
      chat_temperature?: number;
      chat_max_tokens?: number;
      memory_max_tokens?: number;
      personality_configs?: Record<string, any>;
      max_context_messages?: number;
      default_max_tokens?: number;
      embedding_provider?: string;
      embedding_dimension?: number;
      memory_min_similarity?: number;
      memory_context_limit?: number;
      emotion_heuristics?: Record<string, string[]>;
    }) => {
      const res = await api.put("/admin/settings", payload);
      return res.data?.settings || {};
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "settings"] });
    },
  });
};

export const useClearCache = () =>
  useMutation({
    mutationFn: async () => {
      const res = await api.post("/admin/system/clear_cache");
      return res.data;
    },
  });

export const useAdminHealth = () =>
  useQuery({
    queryKey: ["admin", "health"],
    queryFn: async () => {
      const res = await api.get("/admin/health");
      return res.data;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

export const useRecentMemories = (limit: number = 5) =>
  useQuery({
    queryKey: ["memory", "recent", limit],
    queryFn: async () => {
      const res = await api.get(`/memory/recent?limit=${limit}`);
      return res.data;
    },
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });

// Support/admin tools
export const useSeedWelcome = () =>
  useMutation({
    mutationFn: async (payload: { user_id: string; title?: string; message?: string }) => {
      const res = await api.post("/admin/support/seed_welcome", payload);
      return res.data;
    },
  });

export const useResetRelationship = () =>
  useMutation({
    mutationFn: async (payload: {
      user_id: string;
      level?: string;
      progress_score?: number;
      engagement_score?: number;
      affection_score?: number;
      trust_score?: number;
      fun_score?: number;
      active_days?: number;
      reason?: string;
    }) => {
      const res = await api.post("/admin/support/reset_relationship", payload);
      return res.data;
    },
  });

export const useRelationEvents = (userId?: string, limit: number = 20) =>
  useQuery({
    queryKey: ["admin", "relation_events", userId, limit],
    queryFn: async () => {
      if (!userId) return { events: [], total: 0 };
      const res = await api.get(`/admin/support/relation_events`, { params: { user_id: userId, limit } });
      return res.data;
    },
    enabled: !!userId,
    staleTime: 5_000,
    refetchOnWindowFocus: false,
  });
