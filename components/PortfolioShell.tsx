"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Command,
  FileText,
  Mail,
  Sparkles,
  Terminal,
} from "lucide-react";
import { LuminousOrb, type AgentState } from "./LuminousOrb";
import { ReactiveBackdrop } from "./ReactiveBackdrop";
import { ProjectDossier } from "./ProjectDossier";
import {
  LENS_PROMPTS,
  PROFILE,
  PROJECTS,
  retrieveMockRagResponse,
  type AudienceLens,
  type KnowledgeSource,
  type ProjectItem,
} from "@/lib/portfolio-data";

interface ChatTurn {
  id: string;
  query: string;
  answer: string;
  sources: KnowledgeSource[];
  latencyMs: number;
  isStreaming?: boolean;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function PortfolioShell() {
  const [lens, setLens] = useState<AudienceLens>("recruiter");
  const [agentState, setAgentState] = useState<AgentState>("idle");
  const [input, setInput] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [expandedSource, setExpandedSource] = useState<KnowledgeSource | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const turnCounterRef = useRef(0);
  const streamTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const retrieveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const isWorkspace = turns.length > 0;

  // Cmd+K / Ctrl+K shortcut to focus bottom search bar & show options
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        inputRef.current?.blur();
        if (input.trim().length === 0 && turns.length === 0) {
          setAgentState("idle");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [input, turns.length]);

  // Close search options popover when clicking outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
        if (input.trim().length === 0 && turns.length === 0) {
          setAgentState("idle");
        }
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [input, turns.length]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
      if (retrieveTimerRef.current) clearTimeout(retrieveTimerRef.current);
    };
  }, []);

  // Scroll to bottom when new turns stream in
  useEffect(() => {
    if (isWorkspace) {
      threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [turns, isWorkspace]);

  const handleInputChange = (value: string) => {
    setInput(value);
    if (value.trim().length > 0) {
      setAgentState("listening");
    } else if (searchOpen) {
      setAgentState("listening");
    } else {
      setAgentState("idle");
    }
  };

  const handleSearchFocus = () => {
    setSearchOpen(true);
    if (agentState === "idle") {
      setAgentState("listening");
    }
  };

  const submitQuery = (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) return;

    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    if (retrieveTimerRef.current) clearTimeout(retrieveTimerRef.current);

    setInput("");
    setSearchOpen(false);
    setExpandedSource(null);
    setAgentState("retrieving");

    turnCounterRef.current += 1;
    const turnId = `turn-${turnCounterRef.current}`;
    const result = retrieveMockRagResponse(query, lens);

    setTurns((prev) => [
      ...prev,
      {
        id: turnId,
        query,
        answer: "",
        sources: result.sources,
        latencyMs: result.latencyMs,
        isStreaming: true,
      },
    ]);

    if (result.matchedProject) {
      setActiveProject(result.matchedProject);
    }

    // Simulate brief RAG retrieval phase before streaming tokens
    retrieveTimerRef.current = setTimeout(() => {
      setAgentState("responding");
      const words = result.answer.split(" ");
      let wordIndex = 0;

      streamTimerRef.current = setInterval(() => {
        wordIndex += 2;
        const partial = words.slice(0, wordIndex).join(" ");
        const done = wordIndex >= words.length;

        setTurns((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? { ...t, answer: partial, isStreaming: !done }
              : t
          )
        );

        if (done) {
          if (streamTimerRef.current) clearInterval(streamTimerRef.current);
          setAgentState("idle");
        }
      }, 28);
    }, 520);
  };

  const handleReset = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    if (retrieveTimerRef.current) clearTimeout(retrieveTimerRef.current);
    setTurns([]);
    setActiveProject(null);
    setExpandedSource(null);
    setSearchOpen(false);
    setAgentState("idle");
    setInput("");
  };

  const statusLabel =
    agentState === "retrieving"
      ? "Retrieving grounded sources..."
      : agentState === "responding"
        ? "Synthesizing response..."
        : agentState === "listening"
          ? "Listening..."
          : `${PROFILE.role} • Ready`;

  return (
    <div className="relative flex min-h-screen flex-col justify-between">
      <ReactiveBackdrop state={agentState} />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#06070b]/45 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          {/* Left: Identity or Back button */}
          <div className="flex items-center gap-3">
            {isWorkspace ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Overview</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] font-mono text-xs font-semibold text-cyan-300">
                  {PROFILE.monogram}
                </div>
                <span className="text-sm font-medium tracking-tight text-white">
                  {PROFILE.name}
                </span>
              </div>
            )}
          </div>

          {/* Center: Audience Lens Switcher */}
          <div
            className="hidden items-center rounded-full border border-white/10 bg-white/[0.03] p-0.5 sm:flex"
            role="group"
            aria-label="Audience lens"
          >
            {(["recruiter", "founder", "engineer"] as AudienceLens[]).map((item) => {
              const active = lens === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLens(item)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition ${
                    active
                      ? "bg-white/12 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>

          {/* Right: Direct Links */}
          <div className="flex items-center gap-1.5">
            <a
              href={PROFILE.links.github}
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
            <a
              href={PROFILE.links.linkedin}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
            <a
              href={PROFILE.links.email}
              className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              <Mail className="h-3.5 w-3.5 text-cyan-300" />
              <span className="hidden sm:inline">Contact</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!isWorkspace ? (
        /* ================= PURE ORB LANDING STATE ================= */
        <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-between px-4 py-8 sm:px-6">
          {/* Top spacer for vertical optical centering */}
          <div className="h-2" />

          {/* Centerpiece: Floating 3D Luminous Orb */}
          <div
            className={`flex flex-col items-center justify-center transition-all duration-500 ease-out ${
              searchOpen ? "-translate-y-16 scale-90" : "translate-y-0 scale-100"
            }`}
          >
            <div className="animate-orb-float">
              <LuminousOrb state={agentState} size={184} showWaves />
            </div>

            <div className="mt-5 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1 backdrop-blur-md">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    agentState === "idle"
                      ? "bg-emerald-400"
                      : "animate-ping bg-cyan-400"
                  }`}
                />
                <span className="font-mono text-[11px] text-zinc-300">
                  {statusLabel}
                </span>
              </div>
              <p className="mt-3 text-xs tracking-wide text-zinc-400">
                {PROFILE.availability}
              </p>
            </div>
          </div>

          {/* Bottom Docked Search Bar + Click-to-Open Search Options */}
          <div ref={searchContainerRef} className="relative w-full max-w-xl pb-2">
            {/* Floating Search Options Popover */}
            {searchOpen && (
              <div className="absolute right-0 bottom-full left-0 mb-3 overflow-hidden rounded-2xl border border-white/12 bg-[#0a0d16]/90 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
                <div className="mb-2 flex items-center justify-between px-2">
                  <span className="font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
                    Suggested for {lens}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    Esc to close
                  </span>
                </div>

                {/* Audience-aware prompts */}
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {LENS_PROMPTS[lens].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => submitQuery(prompt)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-zinc-200 transition hover:bg-white/[0.07] hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-400/85" />
                      <span className="truncate">{prompt}</span>
                    </button>
                  ))}
                </div>

                {/* Quick-jump Projects */}
                <div className="mt-2.5 border-t border-white/[0.07] pt-2.5">
                  <div className="mb-1.5 px-2 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                    Explore Shipped Work
                  </div>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {PROJECTS.map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() =>
                          submitQuery(
                            `Walk me through ${project.title} and its architecture`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-zinc-300 transition hover:border-cyan-400/40 hover:bg-cyan-500/10 hover:text-white"
                      >
                        <span className="font-mono text-[10px] text-cyan-300/80">
                          {project.index}
                        </span>
                        <span>{project.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Search Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuery(input);
              }}
            >
              <div
                onClick={handleSearchFocus}
                className="group relative flex cursor-text items-center rounded-2xl border border-white/14 bg-white/[0.045] p-1.5 shadow-[0_12px_45px_rgba(0,0,0,0.55)] backdrop-blur-xl transition focus-within:border-cyan-400/55 focus-within:bg-white/[0.07]"
              >
                <Terminal className="ml-3 h-4 w-4 shrink-0 text-zinc-400 group-focus-within:text-cyan-300" />
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onFocus={handleSearchFocus}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Ask my agent anything..."
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-zinc-400 focus:outline-none"
                />
                <div className="flex items-center gap-2 pr-1">
                  <kbd className="hidden items-center gap-0.5 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline-flex">
                    <Command className="h-2.5 w-2.5" />K
                  </kbd>
                  <button
                    type="submit"
                    aria-label="Ask agent"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-zinc-950 transition hover:bg-cyan-200 disabled:opacity-40"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </main>
      ) : (
        /* ================= ACTIVE WORKSPACE STATE ================= */
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:grid lg:grid-cols-12">
          {/* Left / Main: Agent Stream & Citations */}
          <section className="flex flex-col justify-between lg:col-span-7">
            <div>
              {/* Compact Active Orb Header */}
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 backdrop-blur-xl">
                <LuminousOrb state={agentState} size={40} showWaves={false} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">
                      {PROFILE.name} Agent
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-zinc-400 capitalize">
                      {lens} lens
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-cyan-300/85">
                    {statusLabel}
                  </p>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="space-y-5">
                {turns.map((turn) => (
                  <div key={turn.id} className="space-y-3">
                    {/* User Query */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-white/12 bg-white/[0.07] px-4 py-2.5 text-sm text-white backdrop-blur-md">
                        {turn.query}
                      </div>
                    </div>

                    {/* Agent Response */}
                    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl">
                      <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] text-zinc-400">
                        <span className="text-cyan-300/90">
                          Grounded RAG Response
                        </span>
                        <span>
                          {turn.sources.length} sources • {turn.latencyMs}ms
                        </span>
                      </div>

                      <div className="text-sm leading-relaxed text-zinc-200">
                        {turn.answer ? (
                          <>
                            {renderFormattedText(turn.answer)}
                            {turn.isStreaming && (
                              <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse bg-cyan-400 align-middle" />
                            )}
                          </>
                        ) : (
                          <span className="font-mono text-xs text-zinc-400">
                            Scanning indexed knowledge chunks...
                          </span>
                        )}
                      </div>

                      {/* Source Citation Pills */}
                      {!turn.isStreaming && turn.sources.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
                          <span className="font-mono text-[10px] text-zinc-500 uppercase">
                            Sources:
                          </span>
                          {turn.sources.map((src) => {
                            const selected = expandedSource?.id === src.id;
                            return (
                              <button
                                key={src.id}
                                type="button"
                                onClick={() =>
                                  setExpandedSource(selected ? null : src)
                                }
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                                  selected
                                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                                    : "border-white/10 bg-black/30 text-zinc-300 hover:border-white/25 hover:text-white"
                                }`}
                              >
                                <FileText className="h-3 w-3 text-cyan-400/80" />
                                <span>{src.title}</span>
                                <span className="text-zinc-500">
                                  {Math.round(src.score * 100)}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={threadEndRef} />
              </div>
            </div>

            {/* Persistent Follow-up Command Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuery(input);
              }}
              className="sticky bottom-4 mt-6"
            >
              <div className="flex items-center rounded-2xl border border-white/15 bg-[#0a0c14]/90 p-1.5 shadow-2xl backdrop-blur-xl focus-within:border-cyan-400/50">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  placeholder="Ask a follow-up question..."
                  className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send follow-up"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-950 transition hover:bg-cyan-200"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </section>

          {/* Right Panel: Retrieved Project Dossier + Source Chunk Inspector */}
          <aside className="space-y-4 lg:col-span-5">
            {expandedSource && (
              <div className="rounded-2xl border border-cyan-400/25 bg-cyan-950/20 p-4 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-cyan-300">
                    CHUNK INSPECTOR • {Math.round(expandedSource.score * 100)}% MATCH
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedSource(null)}
                    className="font-mono text-[11px] text-zinc-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                <p className="mt-1 font-mono text-[11px] text-zinc-400">
                  {expandedSource.file}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-200">
                  “{expandedSource.excerpt}”
                </p>
              </div>
            )}

            {activeProject && (
              <ProjectDossier
                project={activeProject}
                onDeepDive={(prompt) => submitQuery(prompt)}
              />
            )}

            {/* Quick switcher for other projects */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 backdrop-blur-xl">
              <div className="font-mono text-[11px] tracking-wider text-zinc-400 uppercase">
                Switch Context
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PROJECTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => submitQuery(`Tell me about ${p.title}`)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      activeProject?.id === p.id
                        ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-200"
                        : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {p.index} {p.title}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </main>
      )}

      {/* Subtle Telemetry Footer */}
      <footer className="border-t border-white/[0.05] bg-[#06070b]/50 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 font-mono text-[11px] text-zinc-500 sm:px-6">
          <span>
            ● Grounded RAG Workspace • {PROFILE.indexedDocsCount} indexed sources
          </span>
          <span>{PROFILE.location}</span>
        </div>
      </footer>
    </div>
  );
}
