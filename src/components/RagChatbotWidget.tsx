"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  ChevronDown,
  ChevronUp,
  Database,
  GraduationCap,
  Loader2,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
  getRagStatsAction,
  getuserRoleAction,
  ingestSchoolDataAction,
  queryRagAction,
} from "@/service/rag.action";
import type { IRagSource, IRagStats, RagDocumentType } from "@/service/rag.service";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: IRagSource[];
  isError?: boolean;
}

interface SampleQuery {
  label: string;
  query: string;
  type: RagDocumentType;
  category: "student" | "teacher" | "exam";
}

const ADMIN_INGEST_ROLES = new Set(["SCHOOL_ADMIN", "SUPER_ADMIN", "ADMIN"]);

const SAMPLE_QUERIES: SampleQuery[] = [
  {
    label: "Student name",
    query: "Tell me about student Abir Hossen",
    type: "student",
    category: "student",
  },
  {
    label: "Teacher name",
    query: "Tell me about teacher kabbo",
    type: "teacher",
    category: "teacher",
  },
  {
    label: "Exam info",
    query: "Tell me about MID exam and schedules",
    type: "exam",
    category: "exam",
  },
  {
    label: "School count",
    query: "How many students and teachers are in the school?",
    type: "all",
    category: "student",
  },
];

const TYPE_FILTERS: Array<{ value: RagDocumentType; label: string }> = [
  { value: "all", label: "All" },
  { value: "student", label: "Students" },
  { value: "teacher", label: "Teachers" },
  { value: "exam", label: "Exams" },
];

let messageCounter = 0;
const createMessageId = (prefix: string) => {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
};

export default function RagChatbotWidget() {
  const { role: clientRole, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [selectedType, setSelectedType] = useState<RagDocumentType>("all");
  const [isQuerying, setIsQuerying] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [serverCanIngest, setServerCanIngest] = useState(false);
  const [stats, setStats] = useState<IRagStats | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const clientCanIngest = Boolean(
    isAuthenticated && clientRole && ADMIN_INGEST_ROLES.has(clientRole.toUpperCase())
  );
  const canIngest = serverCanIngest || clientCanIngest;

  useEffect(() => {
    if (!isOpen) return;

    let active = true;

    const loadContext = async () => {
      const [roleRes, statsRes] = await Promise.all([
        getuserRoleAction(),
        getRagStatsAction(),
      ]);

      if (!active) return;

      if (roleRes.success) {
        setServerCanIngest(roleRes.canIngest);
      } else {
        setServerCanIngest(false);
      }

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
    };

    void loadContext();
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 150);

    return () => {
      active = false;
      clearTimeout(focusTimer);
    };
  }, [isOpen, isAuthenticated, clientRole]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isQuerying, isOpen]);

  const toggleSourcePanel = (messageId: string) => {
    setExpandedSources((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }));
  };

  const handleSend = async (
    rawQuery?: string,
    overrideType?: RagDocumentType
  ) => {
    const queryText = (rawQuery ?? input).trim();
    if (!queryText || isQuerying) return;

    const activeType = overrideType ?? selectedType;

    const userMsg: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      content: queryText,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!rawQuery) {
      setInput("");
    }
    setIsQuerying(true);

    try {
      const result = await queryRagAction(
        queryText,
        activeType === "all" ? undefined : activeType
      );

      if (result.success) {
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId("assistant"),
            role: "assistant",
            content: result.data,
            sources: result.sources,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId("assistant-err"),
            role: "assistant",
            content: result.error || "Sorry, I could not find an answer.",
            isError: true,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId("assistant-err"),
          role: "assistant",
          content: "Something went wrong while reaching the AI assistant.",
          isError: true,
        },
      ]);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleIngest = async () => {
    if (!canIngest || isIngesting) return;

    setIsIngesting(true);
    try {
      const result = await ingestSchoolDataAction();
      if (result.success && result.data) {
        toast.success(result.data.message || "School data indexed successfully.");
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId("ingest"),
            role: "assistant",
            content: `Knowledge base updated: ${result.data.studentsIndexed} students, ${result.data.teachersIndexed} teachers, and ${result.data.examsIndexed ?? 0} exams indexed.`,
          },
        ]);
        const statsRes = await getRagStatsAction();
        if (statsRes.success && statsRes.data) {
          setStats(statsRes.data);
        }
      } else {
        const message = result.error || "Failed to ingest student and teacher data.";
        toast.error(message);
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId("ingest-err"),
            role: "assistant",
            content: message,
            isError: true,
          },
        ]);
      }
    } catch {
      toast.error("Failed to ingest school data.");
    } finally {
      setIsIngesting(false);
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    setExpandedSources({});
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex h-[540px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:w-[400px]"
            role="dialog"
            aria-label="School AI Assistant"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 px-4 py-3 text-white dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-semibold leading-tight">
                      School AI Assistant
                    </h2>
                    <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                  </div>
                  <p className="text-[11px] text-white/80">
                    {stats
                      ? `${stats.totalStudents} students · ${stats.totalTeachers} teachers · ${stats.totalExams ?? 0} exams`
                      : "Ask about students, teachers & exams"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                  className="rounded-lg p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Admin / Super Admin Ingest Bar */}
            {canIngest && (
              <div className="flex items-center justify-between gap-2 border-b border-emerald-200/70 bg-emerald-50/80 px-3.5 py-2 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                  <Database className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-medium">Admin Controls</span>
                </div>
                <button
                  type="button"
                  onClick={handleIngest}
                  disabled={isIngesting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isIngesting ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Ingesting...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3 w-3" />
                      Ingest Students & Teachers
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Query Scope Filter */}
            <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2 dark:border-slate-800/80 dark:bg-slate-900/60">
              <span className="mr-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Search in:
              </span>
              {TYPE_FILTERS.map((filter) => {
                const isActive = selectedType === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setSelectedType(filter.value)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                      isActive
                        ? "bg-teal-600 text-white shadow-xs"
                        : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {/* Messages Area */}
            <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      Hi! Ask me anything about our school&apos;s students and
                      teachers. Try one of these sample queries or type a
                      student/teacher name below:
                    </div>
                  </div>

                  <div className="space-y-1.5 pl-9">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      Sample queries
                    </p>
                    <div className="grid gap-1.5">
                      {SAMPLE_QUERIES.map((sample) => (
                        <button
                          key={sample.query}
                          type="button"
                          onClick={() => handleSend(sample.query, sample.type)}
                          disabled={isQuerying}
                          className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 transition hover:border-teal-400 hover:bg-teal-50/50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950/30"
                        >
                          <span className="flex items-center gap-2">
                            {sample.category === "student" ? (
                              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                            ) : sample.category === "exam" ? (
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                            ) : (
                              <Users className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            )}
                            <span className="line-clamp-1">{sample.query}</span>
                          </span>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 group-hover:bg-teal-100 group-hover:text-teal-700 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-teal-900/60 dark:group-hover:text-teal-300">
                            {sample.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isUser = message.role === "user";
                  const sourcesOpen = Boolean(expandedSources[message.id]);
                  const hasSources = Boolean(message.sources?.length);

                  return (
                    <div
                      key={message.id}
                      className={`flex items-start gap-2 ${
                        isUser ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          isUser
                            ? "bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900"
                            : "bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300"
                        }`}
                      >
                        {isUser ? (
                          <User className="h-3.5 w-3.5" />
                        ) : (
                          <Bot className="h-4 w-4" />
                        )}
                      </div>

                      <div
                        className={`max-w-[82%] space-y-1.5 ${
                          isUser ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                            isUser
                              ? "rounded-tr-sm bg-teal-600 text-white"
                              : message.isError
                                ? "rounded-tl-sm border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                                : "rounded-tl-sm bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-100"
                          }`}
                        >
                          {message.content}
                        </div>

                        {hasSources && (
                          <div className="pl-1">
                            <button
                              type="button"
                              onClick={() => toggleSourcePanel(message.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 transition hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400"
                            >
                              {sourcesOpen ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                              {sourcesOpen ? "Hide" : "View"} sources (
                              {message.sources!.length})
                            </button>

                            {sourcesOpen && (
                              <div className="mt-1.5 space-y-1.5">
                                {message.sources!.map((source, index) => (
                                  <div
                                    key={`${source.id}-${index}`}
                                    className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/80"
                                  >
                                    <div className="mb-1 flex items-center justify-between gap-2 font-medium text-slate-700 dark:text-slate-200">
                                      <span>{source.sourceType}</span>
                                      <span className="text-[10px] text-teal-600 dark:text-teal-400">
                                        {Math.round(source.similarity * 100)}% match
                                      </span>
                                    </div>
                                    <p className="line-clamp-3 whitespace-pre-wrap text-slate-600 dark:text-slate-400">
                                      {source.content}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {isQuerying && (
                <div className="flex items-start gap-2">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" />
                    Searching school records...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about students, teachers, or exams..."
                disabled={isQuerying}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-900"
              />
              <button
                type="submit"
                disabled={isQuerying || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isQuerying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close AI chat assistant" : "Open AI chat assistant"}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 text-white shadow-lg shadow-teal-600/30 transition hover:shadow-xl hover:shadow-teal-600/40 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <>
            <MessageCircle className="h-6 w-6 transition-transform group-hover:scale-110" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-amber-400 dark:border-slate-950" />
            </span>
          </>
        )}
      </motion.button>
    </div>
  );
}
