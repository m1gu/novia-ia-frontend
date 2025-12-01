import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useAdminSettings,
  useUpdateAdminSettings,
  useAuthStatus,
  useClearCache,
  useAdminHealth,
  useMemoryStats,
  useRecentMemories,
  useSeedWelcome,
  useResetRelationship,
  useRelationEvents,
} from "../api/hooks";
import { useMutation } from "@tanstack/react-query";
import api from "../api/client";

type LevelThreshold = {
  progress: number;
  affection: number;
  trust: number;
  engagement: number;
  fun: number;
  active_days: number;
};

type DailyRule = {
  delta_high: number;
  delta_low: number;
  delta_none: number;
  bonus_variety: number;
  daily_cap: number;
};

type EngagementRule = {
  active_bonus: number;
  decay_multiplier: number;
  inactive_max_penalty: number;
};

type ProgressWeights = {
  engagement_weight: number;
  affection_weight: number;
  trust_weight: number;
  fun_weight: number;
  base_scale: number;
  bonus_variety: number;
  inactivity_decay: number;
  inactivity_max_penalty: number;
  negative_penalty: number;
  daily_cap: number;
};

const DEFAULT_EMOTION_HEURISTICS: Record<string, string[]> = {
  affection: ["amor", "te quiero", "cari", "querer", "abrazo", "beso", "love", "miss", "hug", "kiss"],
  fun: ["jaja", "jajaja", "haha", "broma", "chiste", "divert", "risa", "lol"],
  trust: ["confío", "confio", "secreto", "intimo", "íntimo", "personal", "vergüenza", "miedo", "temor", "honesto", "sincero"],
};

const DEFAULT_THRESHOLDS: Record<string, LevelThreshold> = {
  assistant_to_amiga: { progress: 30, affection: 20, trust: 15, engagement: 20, fun: 0, active_days: 7 },
  amiga_to_cercana: { progress: 60, affection: 45, trust: 40, engagement: 40, fun: 30, active_days: 20 },
  cercana_to_afectiva: { progress: 85, affection: 70, trust: 65, engagement: 60, fun: 0, active_days: 40 },
};

const DEFAULT_DAILY_RULES: Record<string, DailyRule> = {
  affection: { delta_high: 4, delta_low: 2, delta_none: -2, bonus_variety: 2, daily_cap: 8 },
  trust: { delta_high: 3, delta_low: 2, delta_none: -2, bonus_variety: 2, daily_cap: 8 },
  fun: { delta_high: 4, delta_low: 2, delta_none: -2, bonus_variety: 2, daily_cap: 8 },
};

const DEFAULT_ENGAGEMENT_RULE: EngagementRule = { active_bonus: 2.0, decay_multiplier: 0.95, inactive_max_penalty: 5.0 };

const DEFAULT_PROGRESS_WEIGHTS: ProgressWeights = {
  engagement_weight: 0.25,
  affection_weight: 0.3,
  trust_weight: 0.3,
  fun_weight: 0.15,
  base_scale: 6.0,
  bonus_variety: 3.0,
  inactivity_decay: 0.97,
  inactivity_max_penalty: 5.0,
  negative_penalty: 3.0,
  daily_cap: 10.0,
};

export default function Admin() {
  const navigate = useNavigate();
  const { data: auth } = useAuthStatus();
  const { data: settings } = useAdminSettings();
  const update = useUpdateAdminSettings();
  const clearCache = useClearCache();
  const { data: health } = useAdminHealth();
  const memoryStats = useMemoryStats();
  const recentMemories = useRecentMemories(8);
  const seedWelcome = useSeedWelcome();
  const resetRelationship = useResetRelationship();
  const testGen = useMutation({
    mutationFn: async (payload: { prompt: string; temperature: number; max_tokens: number }) => {
      const res = await api.post("/admin/llm/test/generate", payload);
      return res.data;
    },
  });
  const testEmb = useMutation({
    mutationFn: async (payload: { text: string }) => {
      const res = await api.post("/admin/llm/test/embedding", payload);
      return res.data;
    },
  });

  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [factPrompt, setFactPrompt] = useState("");
  const [corsOrigins, setCorsOrigins] = useState("");
  const [apiPrefix, setApiPrefix] = useState("");
  const [appEnv, setAppEnv] = useState("");
  const [llmProvider, setLlmProvider] = useState("openai");
  const [openaiModel, setOpenaiModel] = useState("");
  const [openaiEmbedding, setOpenaiEmbedding] = useState("");
  const [geminiModel, setGeminiModel] = useState("");
  const [geminiEmbedding, setGeminiEmbedding] = useState("");
  const [qwenModel, setQwenModel] = useState("");
  const [qwenUrl, setQwenUrl] = useState("");
  const [chatTemp, setChatTemp] = useState(0.8);
  const [chatMaxTokens, setChatMaxTokens] = useState(500);
  const [memMaxTokens, setMemMaxTokens] = useState(1000);
  const [testPrompt, setTestPrompt] = useState("Hola, cuǸntame algo breve sobre ti.");
  const [testEmbText, setTestEmbText] = useState("Texto de prueba para embedding.");
  const [personalityConfigs, setPersonalityConfigs] = useState<Record<string, any>>({});
  const [maxContextMessages, setMaxContextMessages] = useState<number | undefined>(undefined);
  const [defaultMaxTokens, setDefaultMaxTokens] = useState<number | undefined>(undefined);
  const [thresholds, setThresholds] = useState<Record<string, LevelThreshold>>(DEFAULT_THRESHOLDS);
  const [dailyRules, setDailyRules] = useState<Record<string, DailyRule>>(DEFAULT_DAILY_RULES);
  const [engagementRule, setEngagementRule] = useState<EngagementRule>(DEFAULT_ENGAGEMENT_RULE);
  const [progressWeights, setProgressWeights] = useState<ProgressWeights>(DEFAULT_PROGRESS_WEIGHTS);
  const [embeddingProvider, setEmbeddingProvider] = useState<string>("");
  const [embeddingDimension, setEmbeddingDimension] = useState<number | undefined>(undefined);
  const [memoryMinSimilarity, setMemoryMinSimilarity] = useState<number>(0.4);
  const [memoryContextLimit, setMemoryContextLimit] = useState<number>(5);
  const [emotionHeuristics, setEmotionHeuristics] = useState<Record<string, string[]>>(DEFAULT_EMOTION_HEURISTICS);
  const [activeTab, setActiveTab] = useState<"general" | "llm" | "personality" | "progression" | "memory" | "support">("general");
  const [seedUserId, setSeedUserId] = useState("");
  const [seedTitle, setSeedTitle] = useState("");
  const [seedMessage, setSeedMessage] = useState("");
  const [resetUserId, setResetUserId] = useState("");
  const [resetLevel, setResetLevel] = useState<string>("");
  const [resetReason, setResetReason] = useState("");
  const [resetScores, setResetScores] = useState({
    progress_score: "",
    engagement_score: "",
    affection_score: "",
    trust_score: "",
    fun_score: "",
    active_days: "",
  });
  const [eventsUserId, setEventsUserId] = useState("");
  const [eventsLimit, setEventsLimit] = useState(20);
  const relationEvents = useRelationEvents(eventsUserId || undefined, eventsLimit);

  useEffect(() => {
    if (settings) {
      setWelcomeMessage(settings.prompts?.welcome_message || "");
      setFactPrompt(settings.prompts?.fact_extraction_prompt || "");
      setCorsOrigins((settings.system?.cors_origins || []).join(","));
      setApiPrefix(settings.system?.api_prefix || "");
      setAppEnv(settings.system?.app_env || "");
      setLlmProvider(settings.llm?.llm_provider || "openai");
      setOpenaiModel(settings.llm?.openai_model || "");
      setOpenaiEmbedding(settings.llm?.openai_embedding_model || "");
      setGeminiModel(settings.llm?.gemini_model || "");
      setGeminiEmbedding(settings.llm?.gemini_embedding_model || "");
      setQwenModel(settings.llm?.qwen_model || "");
      setQwenUrl(settings.llm?.qwen_api_url || "");
      setChatTemp(settings.llm?.chat_temperature ?? 0.8);
      setChatMaxTokens(settings.llm?.chat_max_tokens ?? 500);
      setMemMaxTokens(settings.llm?.memory_max_tokens ?? 1000);
      setPersonalityConfigs(settings.personality || {});
      setMaxContextMessages(settings.chat?.max_context_messages);
      setDefaultMaxTokens(settings.chat?.default_max_tokens);
      setThresholds(settings.progression?.thresholds || DEFAULT_THRESHOLDS);
      setDailyRules(settings.progression?.daily_rules || DEFAULT_DAILY_RULES);
      setEngagementRule(settings.progression?.engagement_rule || DEFAULT_ENGAGEMENT_RULE);
      setProgressWeights(settings.progression?.progress_weights || DEFAULT_PROGRESS_WEIGHTS);
      setEmbeddingProvider(settings.memory?.embedding_provider || "");
      setEmbeddingDimension(settings.memory?.embedding_dimension);
      setMemoryMinSimilarity(settings.memory?.min_similarity ?? 0.4);
      setMemoryContextLimit(settings.memory?.context_limit ?? 5);
      setEmotionHeuristics(settings.memory?.emotion_heuristics || DEFAULT_EMOTION_HEURISTICS);
    }
  }, [settings]);

  // Simple client guard: if not authenticated, send to login
  useEffect(() => {
    if (auth && auth.authenticated === false) {
      navigate("/login", { replace: true });
    }
  }, [auth, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await update.mutateAsync({
      welcome_message: welcomeMessage,
      fact_extraction_prompt: factPrompt,
      cors_origins: corsOrigins.split(",").map((c) => c.trim()).filter(Boolean),
      api_prefix: apiPrefix,
      app_env: appEnv,
      llm_provider: llmProvider,
      openai_model: openaiModel,
      openai_embedding_model: openaiEmbedding,
      gemini_model: geminiModel,
      gemini_embedding_model: geminiEmbedding,
      qwen_model: qwenModel,
      qwen_api_url: qwenUrl,
      chat_temperature: chatTemp,
      chat_max_tokens: chatMaxTokens,
      memory_max_tokens: memMaxTokens,
      personality_configs: personalityConfigs,
      max_context_messages: maxContextMessages,
      default_max_tokens: defaultMaxTokens,
      thresholds,
      daily_rules: dailyRules,
      engagement_rule: engagementRule,
      progress_weights: progressWeights,
      embedding_provider: embeddingProvider,
      embedding_dimension: embeddingDimension,
      memory_min_similarity: memoryMinSimilarity,
      memory_context_limit: memoryContextLimit,
      emotion_heuristics: emotionHeuristics,
    });
  };

  const renderGeneral = () => (
    <form className="glass rounded-xl p-4 space-y-4" onSubmit={handleSave}>
      <h2 className="text-lg font-semibold">General</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">APP_ENV</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={appEnv}
            onChange={(e) => setAppEnv(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">API Prefix</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={apiPrefix}
            onChange={(e) => setApiPrefix(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <label className="block text-sm text-slate-300">CORS origins (coma separadas)</label>
        <input
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
          value={corsOrigins}
          onChange={(e) => setCorsOrigins(e.target.value)}
          placeholder="http://localhost:3000,http://localhost:5173"
        />
      </div>

      <div className="flex flex-wrap gap-3 items-center text-sm text-slate-300">
        <span>Health:</span>
        <span>DB: <strong className={health?.db === "ok" ? "text-green-400" : "text-red-400"}>{health?.db || "..."}</strong></span>
        <span>LLM: <strong className={health?.llm === "ok" ? "text-green-400" : "text-red-400"}>{health?.llm || "..."}</strong></span>
        <span>Env: <strong>{health?.environment || appEnv}</strong></span>
        <button
          type="button"
          className="px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700"
          onClick={() => clearCache.mutateAsync()}
          disabled={clearCache.isPending}
        >
          {clearCache.isPending ? "Clearing..." : "Clear LLM cache"}
        </button>
      </div>

      {update.isError && (
        <p className="text-sm text-red-400">Error saving settings. Try again.</p>
      )}
      {update.isSuccess && (
        <p className="text-sm text-green-400">Settings saved.</p>
      )}

      <button
        type="submit"
        disabled={update.isPending}
        className="bg-primary hover:bg-violet-700 transition rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
      >
        {update.isPending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );

  const renderLlm = () => (
    <form className="glass rounded-xl p-4 space-y-4" onSubmit={handleSave}>
      <h2 className="text-lg font-semibold">LLM & Embeddings</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Proveedor</label>
          <select
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={llmProvider}
            onChange={(e) => setLlmProvider(e.target.value)}
          >
            <option value="openai">openai</option>
            <option value="gemini">gemini</option>
            <option value="qwen">qwen</option>
            <option value="qwen_local">qwen_local</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Chat temperature</label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="2"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={chatTemp}
            onChange={(e) => setChatTemp(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Chat max tokens</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={chatMaxTokens}
            onChange={(e) => setChatMaxTokens(parseInt(e.target.value, 10) || 0)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Memory max tokens</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={memMaxTokens}
            onChange={(e) => setMemMaxTokens(parseInt(e.target.value, 10) || 0)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Max context messages</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={maxContextMessages ?? ""}
            onChange={(e) => setMaxContextMessages(e.target.value ? parseInt(e.target.value, 10) : undefined)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Default max tokens (chat)</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={defaultMaxTokens ?? ""}
            onChange={(e) => setDefaultMaxTokens(e.target.value ? parseInt(e.target.value, 10) : undefined)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">OpenAI model</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={openaiModel}
            onChange={(e) => setOpenaiModel(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">OpenAI embedding model</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={openaiEmbedding}
            onChange={(e) => setOpenaiEmbedding(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Gemini model</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={geminiModel}
            onChange={(e) => setGeminiModel(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Gemini embedding model</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={geminiEmbedding}
            onChange={(e) => setGeminiEmbedding(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Qwen model</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={qwenModel}
            onChange={(e) => setQwenModel(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Qwen API URL</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={qwenUrl}
            onChange={(e) => setQwenUrl(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Probar generaci��n</label>
          <textarea
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[80px]"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
          />
          <button
            type="button"
            onClick={() => testGen.mutateAsync({ prompt: testPrompt, temperature: chatTemp, max_tokens: 200 })}
            className="bg-slate-800 border border-slate-700 px-3 py-1 rounded hover:bg-slate-700"
          >
            {testGen.isPending ? "Testing..." : "Test generate"}
          </button>
          {testGen.data && (
            <div className="text-xs text-slate-300 bg-slate-800 rounded p-2 mt-2 whitespace-pre-wrap">
              <div className="mb-1">Model: {testGen.data.model} | Provider: {testGen.data.provider}</div>
              {testGen.data.content}
            </div>
          )}
          {testGen.isError && <p className="text-xs text-red-400">Error testing generation.</p>}
        </div>

        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Probar embedding</label>
          <textarea
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[80px]"
            value={testEmbText}
            onChange={(e) => setTestEmbText(e.target.value)}
          />
          <button
            type="button"
            onClick={() => testEmb.mutateAsync({ text: testEmbText })}
            className="bg-slate-800 border border-slate-700 px-3 py-1 rounded hover:bg-slate-700"
          >
            {testEmb.isPending ? "Testing..." : "Test embedding"}
          </button>
          {testEmb.data && (
            <div className="text-xs text-slate-300 bg-slate-800 rounded p-2 mt-2">
              Provider: {testEmb.data.provider} | Dimensions: {testEmb.data.dimensions}
            </div>
          )}
          {testEmb.isError && <p className="text-xs text-red-400">Error testing embedding.</p>}
        </div>
      </div>

      {update.isError && (
        <p className="text-sm text-red-400">Error saving settings. Try again.</p>
      )}
      {update.isSuccess && (
        <p className="text-sm text-green-400">Settings saved.</p>
      )}

      <button
        type="submit"
        disabled={update.isPending}
        className="bg-primary hover:bg-violet-700 transition rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
      >
        {update.isPending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );

  const renderPersonality = () => (
    <form className="glass rounded-xl p-4 space-y-4" onSubmit={handleSave}>
      <h2 className="text-lg font-semibold">Personalidad & Prompts</h2>

      <div className="space-y-2">
        <label className="block text-sm text-slate-300">Mensaje de bienvenida</label>
        <textarea
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[80px]"
          value={welcomeMessage}
          onChange={(e) => setWelcomeMessage(e.target.value)}
          placeholder="Hola, soy Aria..."
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm text-slate-300">Prompt de extracci��n de hechos</label>
        <textarea
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[180px] font-mono"
          value={factPrompt}
          onChange={(e) => setFactPrompt(e.target.value)}
          placeholder="Eres un asistente especializado en extraer..."
        />
        <p className="text-xs text-slate-500">
          Debe incluir el placeholder {'{message}'} para insertar el mensaje del usuario.
        </p>
      </div>

      <div className="space-y-2">
        <label className="block text-sm text-slate-300">Personalidad (JSON por nivel)</label>
        <textarea
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[160px] font-mono"
          value={JSON.stringify(personalityConfigs, null, 2)}
          onChange={(e) => {
            try {
              const val = JSON.parse(e.target.value);
              setPersonalityConfigs(val);
            } catch {
              // ignore invalid JSON typing
            }
          }}
          placeholder='{ "asistente": { "tone": "...", "expressions": ["..."] }, "amiga": { ... } }'
        />
        <p className="text-xs text-slate-500">
          Estructura: asistente / amiga / cercana / afectiva con sus campos: addressing_style, tone, expressions, emoji_frequency, use_nicknames, proactive_topics, boundaries.
        </p>
      </div>

      {update.isError && (
        <p className="text-sm text-red-400">Error saving settings. Try again.</p>
      )}
      {update.isSuccess && (
        <p className="text-sm text-green-400">Settings saved.</p>
      )}

      <button
        type="submit"
        disabled={update.isPending}
        className="bg-primary hover:bg-violet-700 transition rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
      >
        {update.isPending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );

  const renderProgression = () => {
    const renderThresholdInputs = (key: string, label: string) => {
      const val = thresholds[key] || DEFAULT_THRESHOLDS[key];
      return (
        <div className="space-y-2 border border-slate-800 rounded-lg p-3 bg-slate-800/40">
          <p className="text-sm font-semibold text-slate-200">{label}</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            {["progress", "affection", "trust", "engagement", "fun", "active_days"].map((field) => (
              <label key={field} className="space-y-1">
                <span className="block text-xs text-slate-400 capitalize">{field.replace("_", " ")}</span>
                <input
                  type="number"
                  min="0"
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm"
                  value={(val as any)?.[field] ?? 0}
                  onChange={(e) =>
                    setThresholds((prev) => ({
                      ...prev,
                      [key]: {
                        ...(prev[key] || DEFAULT_THRESHOLDS[key]),
                        [field]: parseInt(e.target.value, 10) || 0,
                      },
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>
      );
    };

    const renderDailyRule = (metric: string) => {
      const val = dailyRules[metric] || DEFAULT_DAILY_RULES[metric];
      return (
        <div className="space-y-2 border border-slate-800 rounded-lg p-3 bg-slate-800/40">
          <p className="text-sm font-semibold text-slate-200">{metric}</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
            {["delta_high", "delta_low", "delta_none", "bonus_variety", "daily_cap"].map((field) => (
              <label key={field} className="space-y-1">
                <span className="block text-xs text-slate-400 capitalize">{field.replace("_", " ")}</span>
                <input
                  type="number"
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm"
                  value={(val as any)?.[field] ?? 0}
                  onChange={(e) =>
                    setDailyRules((prev) => ({
                      ...prev,
                      [metric]: {
                        ...(prev[metric] || DEFAULT_DAILY_RULES[metric]),
                        [field]: parseInt(e.target.value, 10) || 0,
                      },
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>
      );
    };

    return (
      <form className="glass rounded-xl p-4 space-y-4" onSubmit={handleSave}>
        <h2 className="text-lg font-semibold">Progresi��n</h2>

        <div className="space-y-3">
          <p className="text-sm text-slate-300 font-semibold">Umbrales de nivel</p>
          <div className="grid grid-cols-1 gap-3">
            {renderThresholdInputs("assistant_to_amiga", "Assistant → Amiga")}
            {renderThresholdInputs("amiga_to_cercana", "Amiga → Cercana")}
            {renderThresholdInputs("cercana_to_afectiva", "Cercana → Afectiva")}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-slate-300 font-semibold">Reglas diarias (affection / trust / fun)</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {["affection", "trust", "fun"].map((metric) => (
              <div key={metric}>{renderDailyRule(metric)}</div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-slate-300 font-semibold">Regla de engagement</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { key: "active_bonus", label: "Active bonus" },
              { key: "decay_multiplier", label: "Decay multiplier" },
              { key: "inactive_max_penalty", label: "Inactive max penalty" },
            ].map((item) => (
              <label key={item.key} className="space-y-1 text-sm">
                <span className="block text-xs text-slate-400">{item.label}</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm"
                  value={(engagementRule as any)?.[item.key] ?? 0}
                  onChange={(e) =>
                    setEngagementRule((prev) => ({
                      ...prev,
                      [item.key]: parseFloat(e.target.value) || 0,
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-slate-300 font-semibold">Pesos de progreso</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              "engagement_weight",
              "affection_weight",
              "trust_weight",
              "fun_weight",
              "base_scale",
              "bonus_variety",
              "inactivity_decay",
              "inactivity_max_penalty",
              "negative_penalty",
              "daily_cap",
            ].map((field) => (
              <label key={field} className="space-y-1 text-sm">
                <span className="block text-xs text-slate-400 capitalize">{field.replace("_", " ")}</span>
                <input
                  type="number"
                  step="0.01"
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm"
                  value={(progressWeights as any)?.[field] ?? 0}
                  onChange={(e) =>
                    setProgressWeights((prev) => ({
                      ...prev,
                      [field]: parseFloat(e.target.value) || 0,
                    }))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        {update.isError && (
          <p className="text-sm text-red-400">Error saving settings. Try again.</p>
        )}
        {update.isSuccess && (
          <p className="text-sm text-green-400">Settings saved.</p>
        )}

        <button
          type="submit"
          disabled={update.isPending}
          className="bg-primary hover:bg-violet-700 transition rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
        >
          {update.isPending ? "Saving..." : "Save changes"}
        </button>
      </form>
    );
  };

  const renderMemory = () => (
    <form className="glass rounded-xl p-4 space-y-4" onSubmit={handleSave}>
      <h2 className="text-lg font-semibold">Memorias</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Proveedor de embeddings</label>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={embeddingProvider}
            onChange={(e) => setEmbeddingProvider(e.target.value)}
            placeholder="openai / gemini / qwen / custom"
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Dimensión de embedding</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={embeddingDimension ?? ""}
            onChange={(e) => setEmbeddingDimension(e.target.value ? parseInt(e.target.value, 10) : undefined)}
            placeholder="1536 / 3072 / 4096"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Umbral min_similarity</label>
          <input
            type="number"
            min="0"
            max="1"
            step="0.01"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={memoryMinSimilarity}
            onChange={(e) => setMemoryMinSimilarity(parseFloat(e.target.value) || 0)}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm text-slate-300">Límite de memorias en contexto</label>
          <input
            type="number"
            min="1"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={memoryContextLimit}
            onChange={(e) => setMemoryContextLimit(parseInt(e.target.value, 10) || 0)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-sm text-slate-300">Heurísticas de emoción (JSON por emoción)</label>
        <textarea
          className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm min-h-[140px] font-mono"
          value={JSON.stringify(emotionHeuristics, null, 2)}
          onChange={(e) => {
            try {
              const val = JSON.parse(e.target.value);
              setEmotionHeuristics(val);
            } catch {
              // ignore invalid JSON
            }
          }}
          placeholder='{"affection":["amor","cari"],"trust":["confio"],"fun":["jaja"]}'
        />
        <p className="text-xs text-slate-500">
          Claves sugeridas: affection, trust, fun. Valores: listas de palabras clave por emoción.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center text-sm text-slate-300">
        <button
          type="button"
          className="px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700"
          onClick={() => memoryStats.refetch()}
          disabled={memoryStats.isFetching}
        >
          {memoryStats.isFetching ? "Cargando stats..." : "Ver stats"}
        </button>
        <button
          type="button"
          className="px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700"
          onClick={() => recentMemories.refetch()}
          disabled={recentMemories.isFetching}
        >
          {recentMemories.isFetching ? "Cargando muestras..." : "Muestras recientes"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-sm font-semibold">Stats</p>
          {memoryStats.data ? (
            <div className="text-xs text-slate-300 space-y-1 bg-slate-800 border border-slate-700 rounded p-3">
              <div>Total: {memoryStats.data.total_memories}</div>
              <div>Por tipo: {JSON.stringify(memoryStats.data.by_type || {})}</div>
              <div>Más antigua: {memoryStats.data.oldest_memory || "--"}</div>
              <div>Más reciente: {memoryStats.data.newest_memory || "--"}</div>
              {memoryStats.data.most_accessed && (
                <div>
                  Más accedida: <span className="font-semibold">{memoryStats.data.most_accessed.content}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Presiona "Ver stats" para cargar.</p>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Muestras recientes</p>
          {recentMemories.data ? (
            <div className="text-xs text-slate-300 space-y-2 bg-slate-800 border border-slate-700 rounded p-3 max-h-64 overflow-y-auto">
              {recentMemories.data.map((m: any) => (
                <div key={m.id} className="border-b border-slate-700 pb-2 last:border-0 last:pb-0">
                  <div className="text-[11px] text-slate-400">{m.memory_type}</div>
                  <div>{m.content}</div>
                  <div className="text-[11px] text-slate-500">imp: {m.importance} | acc: {m.access_count}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Presiona "Muestras recientes" para cargar.</p>
          )}
        </div>
      </div>

      {update.isError && (
        <p className="text-sm text-red-400">Error saving settings. Try again.</p>
      )}
      {update.isSuccess && (
        <p className="text-sm text-green-400">Settings saved.</p>
      )}

      <button
        type="submit"
        disabled={update.isPending}
        className="bg-primary hover:bg-violet-700 transition rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
      >
        {update.isPending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );

  const tabs = [
    { key: "general", label: "General" },
    { key: "llm", label: "LLM & Embeddings" },
    { key: "personality", label: "Personalidad & Prompts" },
    { key: "progression", label: "Progresión" },
    { key: "memory", label: "Memorias" },
    { key: "support", label: "Soporte" },
  ] as const;

  const renderSupport = () => (
    <div className="glass rounded-xl p-4 space-y-6">
      <h2 className="text-lg font-semibold">Herramientas de soporte</h2>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-slate-200">Generar seed de bienvenida</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="user_id"
            value={seedUserId}
            onChange={(e) => setSeedUserId(e.target.value)}
          />
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="Título opcional"
            value={seedTitle}
            onChange={(e) => setSeedTitle(e.target.value)}
          />
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="Mensaje de bienvenida (opcional)"
            value={seedMessage}
            onChange={(e) => setSeedMessage(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="bg-slate-800 border border-slate-700 px-3 py-2 rounded hover:bg-slate-700 text-sm"
          onClick={() => seedWelcome.mutate({ user_id: seedUserId, title: seedTitle || undefined, message: seedMessage || undefined })}
          disabled={seedWelcome.isPending || !seedUserId}
        >
          {seedWelcome.isPending ? "Generando..." : "Generar seed"}
        </button>
        {seedWelcome.isSuccess && seedWelcome.data && (
          <p className="text-xs text-green-400">
            Conversación {seedWelcome.data.conversation_id} creada {seedWelcome.data.welcome_message_id ? `(mensaje ${seedWelcome.data.welcome_message_id})` : ""}
          </p>
        )}
        {seedWelcome.isError && <p className="text-xs text-red-400">Error al generar seed.</p>}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-slate-200">Reset relación</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="user_id"
            value={resetUserId}
            onChange={(e) => setResetUserId(e.target.value)}
          />
          <select
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            value={resetLevel}
            onChange={(e) => setResetLevel(e.target.value)}
          >
            <option value="">Nivel por defecto</option>
            <option value="assistant">assistant</option>
            <option value="amiga">amiga</option>
            <option value="cercana">cercana</option>
            <option value="afectiva">afectiva</option>
          </select>
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="Razón"
            value={resetReason}
            onChange={(e) => setResetReason(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { key: "progress_score", label: "Progress" },
            { key: "engagement_score", label: "Engagement" },
            { key: "affection_score", label: "Affection" },
            { key: "trust_score", label: "Trust" },
            { key: "fun_score", label: "Fun" },
            { key: "active_days", label: "Active days" },
          ].map((item) => (
            <input
              key={item.key}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              placeholder={`${item.label} (opcional)`}
              value={(resetScores as any)[item.key]}
              onChange={(e) =>
                setResetScores((prev) => ({
                  ...prev,
                  [item.key]: e.target.value,
                }))
              }
            />
          ))}
        </div>
        <button
          type="button"
          className="bg-slate-800 border border-slate-700 px-3 py-2 rounded hover:bg-slate-700 text-sm"
          disabled={resetRelationship.isPending || !resetUserId}
          onClick={() => {
            const payload: any = { user_id: resetUserId, reason: resetReason || undefined };
            if (resetLevel) payload.level = resetLevel;
            Object.entries(resetScores).forEach(([k, v]) => {
              if (v !== "") payload[k] = parseInt(v as string, 10);
            });
            resetRelationship.mutate(payload);
          }}
        >
          {resetRelationship.isPending ? "Reseteando..." : "Reset relación"}
        </button>
        {resetRelationship.isSuccess && <p className="text-xs text-green-400">Relación reseteada.</p>}
        {resetRelationship.isError && <p className="text-xs text-red-400">Error al resetear relación.</p>}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold text-slate-200">Ver eventos de relación</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            placeholder="user_id"
            value={eventsUserId}
            onChange={(e) => setEventsUserId(e.target.value)}
          />
          <input
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
            type="number"
            min="1"
            value={eventsLimit}
            onChange={(e) => setEventsLimit(parseInt(e.target.value, 10) || 10)}
          />
          <button
            type="button"
            className="bg-slate-800 border border-slate-700 px-3 py-2 rounded hover:bg-slate-700 text-sm"
            onClick={() => relationEvents.refetch()}
            disabled={!eventsUserId || relationEvents.isFetching}
          >
            {relationEvents.isFetching ? "Buscando..." : "Buscar"}
          </button>
        </div>
        <div className="overflow-x-auto text-sm">
          {relationEvents.data?.events?.length ? (
            <table className="min-w-full text-left text-xs text-slate-200">
              <thead className="text-slate-400">
                <tr>
                  <th className="px-2 py-1">Fecha</th>
                  <th className="px-2 py-1">Old</th>
                  <th className="px-2 py-1">New</th>
                  <th className="px-2 py-1">Razón</th>
                  <th className="px-2 py-1">Modo</th>
                </tr>
              </thead>
              <tbody>
                {relationEvents.data.events.map((ev: any) => (
                  <tr key={ev.id} className="border-b border-slate-800">
                    <td className="px-2 py-1">{ev.created_at}</td>
                    <td className="px-2 py-1">{ev.old_level || "-"}</td>
                    <td className="px-2 py-1">{ev.new_level || "-"}</td>
                    <td className="px-2 py-1">{ev.reason || "-"}</td>
                    <td className="px-2 py-1">{ev.mode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-xs text-slate-500">No hay eventos cargados.</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Admin Panel</p>
            <h1 className="text-2xl font-semibold">Novia IA Controls</h1>
          </div>
          <button
            className="text-sm px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700"
            onClick={() => navigate("/")}
          >
            Back
          </button>
        </header>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`px-4 py-2 rounded-lg border text-sm transition ${
                activeTab === tab.key
                  ? "bg-primary border-primary text-white"
                  : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
              }`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "general" && renderGeneral()}
        {activeTab === "llm" && renderLlm()}
        {activeTab === "personality" && renderPersonality()}
        {activeTab === "progression" && renderProgression()}
        {activeTab === "memory" && renderMemory()}
        {activeTab === "support" && renderSupport()}
      </div>
    </div>
  );
}
