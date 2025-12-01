import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  useConversations,
  useProfile,
  useMessages,
  useSendMessageStream,
  useCreateConversation,
} from "../api/hooks";
import { supabase } from "../lib/supabase";

const LEVEL_EMOJI: Record<string, string> = {
  assistant: "🧭",
  amiga: "😊",
  cercana: "🤗",
  afectiva: "❤️",
};

export default function Home() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const { data: conversations, isLoading: conversationsLoading } = useConversations();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const creatingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const { data: messages, isLoading: messagesLoading } = useMessages(conversationId || undefined);
  const createConversation = useCreateConversation();
  const streamMessage = useSendMessageStream();
  const [message, setMessage] = useState("");
  const [pendingMessages, setPendingMessages] = useState<any[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  const orderedMessages = useMemo(() => {
    if (!messages) return [];
    return [...messages].sort(
      (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [messages]);

  const combinedMessages = useMemo(() => {
    return [...orderedMessages, ...pendingMessages].sort(
      (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  }, [orderedMessages, pendingMessages]);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  };

  useEffect(() => {
    if (conversationId || conversationsLoading || creatingRef.current) return;

    const ensureConversation = async () => {
      creatingRef.current = true;
      try {
        const stored = localStorage.getItem("conversationId");
        if (stored) {
          setConversationId(stored);
          creatingRef.current = false;
          return;
        }

        if (conversations?.conversations?.length) {
          const id = conversations.conversations[0].id;
          setConversationId(id);
          localStorage.setItem("conversationId", id);
          return;
        }

        const created = await createConversation.mutateAsync("Main chat");
        setConversationId(created.id);
        localStorage.setItem("conversationId", created.id);
      } catch (err: any) {
        setInitError(err?.message || "Could not initialize conversation.");
      } finally {
        creatingRef.current = false;
      }
    };

    void ensureConversation();
  }, [conversationId, conversations, conversationsLoading, createConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [combinedMessages, isTyping]);

  const levelLabel = useMemo(() => profile?.level || "assistant", [profile]);
  const levelIcon = LEVEL_EMOJI[levelLabel] || "💬";
  const metrics = {
    progress: Math.min(100, profile?.progress_score ?? 0),
    engagement: Math.min(100, profile?.engagement_score ?? 0),
    affection: Math.min(100, profile?.affection_score ?? 0),
    trust: Math.min(100, profile?.trust_score ?? 0),
    fun: Math.min(100, profile?.fun_score ?? 0),
  };

  const handleSend = async () => {
    if (!message.trim() || !conversationId || streamMessage.isPending) return;
    const tempUser = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: message,
      created_at: new Date().toISOString(),
      optimistic: true,
    };
    const tempAssistant = {
      id: `temp-assistant-${Date.now()}`,
      role: "assistant",
      content: "",
      created_at: new Date().toISOString(),
      optimistic: true,
    };
    setPendingMessages((prev) => [...prev, tempUser, tempAssistant]);
    setMessage("");
    setIsTyping(true);
    scrollToBottom();
    try {
      await streamMessage.mutateAsync({
        message,
        conversation_id: conversationId,
        onChunk: (partial) => {
          setPendingMessages((prev) =>
            prev.map((m) => (m.id === tempAssistant.id ? { ...m, content: partial } : m)),
          );
          scrollToBottom();
        },
      });
    } catch (err) {
      setPendingMessages((prev) =>
        prev.filter((m) => m.id !== tempUser.id && m.id !== tempAssistant.id),
      );
      setIsTyping(false);
      throw err;
    }
    setPendingMessages([]);
    setIsTyping(false);
  };

  return (
    <div className="min-h-screen h-screen bg-slate-900 text-slate-100 overflow-hidden">
      <header className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">Novia IA MVP</p>
          <h1 className="text-xl font-semibold">Chat</h1>
        </div>
        <button
          className="text-sm px-3 py-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700"
          onClick={async () => {
            try {
              await supabase.auth.signOut();
            } catch (err) {
              // ignore signout errors
            }
            localStorage.removeItem("token");
            localStorage.removeItem("conversationId");
            qc.clear();
            navigate("/login", { replace: true });
          }}
        >
          Logout
        </button>
      </header>

      <main className="p-6 grid grid-cols-1 lg:grid-cols-10 gap-4 h-[calc(100vh-88px)] overflow-hidden">
        <section className="glass rounded-xl p-4 lg:col-span-7 flex flex-col h-full overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Conversation</h2>
            <span className="text-xs text-slate-400">
              {conversationId ? "Active" : "Preparing chat..."}
            </span>
          </div>
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto rounded border border-slate-800 p-3 space-y-2 bg-slate-800/50"
          >
            {initError && <p className="text-red-400 text-sm">{initError}</p>}
            {messagesLoading && <p className="text-slate-400 text-sm">Loading messages...</p>}
            {!messagesLoading && (!messages || messages.length === 0) && (
              <p className="text-slate-500 text-sm">Start chatting with Aria.</p>
            )}
            {combinedMessages?.map((m: any) => (
              <div key={m.id} className="text-sm">
                <span className="font-semibold text-primary">
                  {m.role === "user" ? "You" : "Aria"}:
                </span>{" "}
                <span className="text-slate-200">{m.content}</span>
              </div>
            ))}
            {isTyping && <div className="text-sm text-slate-400">Aria is typing...</div>}
          </div>
        </section>

        <section className="glass rounded-xl p-4 lg:col-span-3 flex flex-col h-full">
          <div className="flex flex-col items-center mb-4">
            <div className="w-full rounded-lg overflow-hidden bg-slate-800 border border-slate-700">
              <img
                src="/novia-ia.jpg"
                alt="Aria avatar"
                className="w-full max-h-[250px] object-contain"
              />
            </div>
            <div className="w-full mt-4 text-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Relationship</span>
                <span className="font-semibold">
                  {levelIcon} {levelLabel}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Last interaction</span>
                <span className="text-slate-200 text-xs">
                  {profile?.last_interaction_at || "--"}
                </span>
              </div>
              <div className="mt-4 space-y-2">
                {[
                  { label: "Progress", value: metrics.progress, icon: "📈" },
                  { label: "Engagement", value: metrics.engagement, icon: "⚡" },
                  { label: "Affection", value: metrics.affection, icon: "💖" },
                  { label: "Trust", value: metrics.trust, icon: "🔒" },
                  { label: "Fun", value: metrics.fun, icon: "🎉" },
                ].map((m) => (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1" title={m.label}>
                        <span>{m.icon}</span>
                        <span>{m.label}</span>
                      </span>
                      <span className="text-slate-300">{m.value}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden" title={m.label}>
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${m.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-3 min-h-[20%]">
            <label className="text-sm text-slate-400">Message</label>
            <form
              className="flex flex-col gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                await handleSend();
              }}
            >
              <textarea
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm h-32 resize-none"
                placeholder="Tell Aria what's on your mind..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    await handleSend();
                  }
                }}
                disabled={!conversationId || streamMessage.isPending}
              />
              <button
                type="submit"
                disabled={!conversationId || streamMessage.isPending}
                className="w-full bg-primary hover:bg-violet-700 transition rounded-lg py-2 font-semibold disabled:opacity-60"
              >
                {streamMessage.isPending ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
