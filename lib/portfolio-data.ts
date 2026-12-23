export type AudienceLens = "recruiter" | "founder" | "engineer";

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  tagline: string;
  outcome: string;
  stack: string[];
  year: string;
  repoUrl: string;
  liveUrl: string;
  architecture: string[];
  metrics: { label: string; value: string }[];
  sourceFile: string;
}

export interface KnowledgeSource {
  id: string;
  title: string;
  file: string;
  category: "project" | "experience" | "architecture" | "bio";
  excerpt: string;
  score: number;
  projectId?: string;
}

export interface AgentResponsePayload {
  answer: string;
  sources: KnowledgeSource[];
  matchedProject?: ProjectItem;
  latencyMs: number;
}

export const PROFILE = {
  name: "Aarav Mehta",
  monogram: "AM",
  role: "AI Systems & Product Engineer",
  availability: "Available for Senior & Founding Engineer roles",
  headline: "Building AI systems & interfaces that feel effortless.",
  subheadline:
    "Ask my agent anything about my shipped products, RAG architectures, or engineering decisions.",
  location: "Bengaluru / Remote",
  links: {
    github: "https://github.com/pk3808",
    linkedin: "https://linkedin.com",
    email: "mailto:hello@aaravmehta.dev",
    resume: "#resume",
  },
  indexedDocsCount: 14,
};

export const PROJECTS: ProjectItem[] = [
  {
    id: "nexus-rag",
    index: "01",
    title: "Nexus RAG Engine",
    tagline: "Hybrid semantic + BM25 retrieval pipeline with sub-30ms citations",
    outcome: "Cut hallucination rate by 64% across 40k+ internal engineering docs",
    stack: ["Next.js", "TypeScript", "pgvector", "OpenAI"],
    year: "2026",
    repoUrl: "https://github.com/pk3808",
    liveUrl: "https://example.com",
    architecture: [
      "Semantic chunking by AST & markdown heading boundaries rather than fixed token windows.",
      "Reciprocal Rank Fusion (RRF) combining dense embeddings with sparse BM25 keyword scores.",
      "Streamed token responses paired with verifiable inline chunk IDs for instant source inspection.",
    ],
    metrics: [
      { label: "P95 Retrieval", value: "24ms" },
      { label: "Citation Precision", value: "96.4%" },
      { label: "Indexed Chunks", value: "42,800" },
    ],
    sourceFile: "docs/projects/nexus-rag.md",
  },
  {
    id: "pulse-telemetry",
    index: "02",
    title: "Pulse Edge Telemetry",
    tagline: "Real-time observability & anomaly stream for distributed LLM workers",
    outcome: "Processed 1.8M events/min at $0.12 per million events",
    stack: ["Go", "ClickHouse", "WebSockets", "React"],
    year: "2025",
    repoUrl: "https://github.com/pk3808",
    liveUrl: "https://example.com",
    architecture: [
      "Lock-free ring buffer ingestion in Go batching spans every 250ms into ClickHouse.",
      "Adaptive sampling keeps 100% of error/high-latency traces while compressing healthy traffic.",
      "WebGL-accelerated timeline canvas rendering 60fps trace waterfalls in the browser.",
    ],
    metrics: [
      { label: "Throughput", value: "1.8M/min" },
      { label: "Ingest Cost", value: "-78%" },
      { label: "UI Frame Rate", value: "60 fps" },
    ],
    sourceFile: "docs/projects/pulse-telemetry.md",
  },
  {
    id: "synth-canvas",
    index: "03",
    title: "Synth Canvas UI",
    tagline: "Generative UI runtime turning agent tool calls into live React surfaces",
    outcome: "Adopted by 12 product teams to replace static chatbot threads",
    stack: ["React 19", "Tailwind", "WebGL", "Zod"],
    year: "2025",
    repoUrl: "https://github.com/pk3808",
    liveUrl: "https://example.com",
    architecture: [
      "Schema-validated tool outputs map deterministically to typed interactive React cards.",
      "Optimistic skeleton states stream in before final model completion to eliminate dead air.",
      "Zero-runtime CSS tokens with GPU-composited transitions for instant spatial feedback.",
    ],
    metrics: [
      { label: "First Paint", value: "110ms" },
      { label: "Team Adoption", value: "12 squads" },
      { label: "Bundle Size", value: "18.4 kB" },
    ],
    sourceFile: "docs/projects/synth-canvas.md",
  },
];

export const LENS_PROMPTS: Record<AudienceLens, string[]> = {
  recruiter: [
    "Pitch me in 30 seconds",
    "Walk through Nexus RAG Engine",
    "Core tech stack & strengths",
    "Availability & contact info",
  ],
  founder: [
    "How fast can you ship 0→1?",
    "Biggest product impact so far",
    "Walk through Synth Canvas UI",
    "How we can work together",
  ],
  engineer: [
    "Deep dive into RAG architecture",
    "How Pulse handles 1.8M events/min",
    "Why Generative UI over plain chat?",
    "Trade-offs in your stack",
  ],
};

export function retrieveMockRagResponse(
  query: string,
  lens: AudienceLens
): AgentResponsePayload {
  const q = query.toLowerCase();

  // Match specific projects first
  if (q.includes("nexus") || q.includes("rag") || q.includes("retrieval") || q.includes("architecture")) {
    const project = PROJECTS[0];
    return {
      answer:
        lens === "engineer"
          ? `Nexus RAG Engine uses **AST-aware semantic chunking** paired with **Reciprocal Rank Fusion (RRF)** over pgvector + BM25. Instead of dumping raw top-k text into the prompt, each retrieved chunk carries a deterministic ID and similarity score, cutting hallucinations by 64% while keeping P95 retrieval at 24ms.`
          : `I built **Nexus RAG Engine** to solve the biggest failure mode in enterprise AI: confident hallucinations. By combining semantic vector search with exact keyword ranking and verifiable inline citations, it cut hallucination rates by **64%** across 40k+ docs with 24ms P95 retrieval.`,
      matchedProject: project,
      latencyMs: 18,
      sources: [
        {
          id: "src-1",
          title: "Nexus RAG Engine — Architecture",
          file: project.sourceFile,
          category: "project",
          excerpt:
            "Reciprocal Rank Fusion combines dense embeddings with BM25 keyword scores; AST chunking preserves code & heading context.",
          score: 0.96,
          projectId: project.id,
        },
        {
          id: "src-2",
          title: "Evaluation Benchmarks (Q4)",
          file: "docs/benchmarks/rag-evals.json",
          category: "architecture",
          excerpt:
            "Citation precision reached 96.4% across 1,200 golden-set queries; P95 vector+keyword lookup measured at 24ms.",
          score: 0.89,
        },
      ],
    };
  }

  if (q.includes("pulse") || q.includes("telemetry") || q.includes("1.8m") || q.includes("scale") || q.includes("go")) {
    const project = PROJECTS[1];
    return {
      answer:
        lens === "engineer"
          ? `**Pulse Edge Telemetry** ingests 1.8M spans/min using a lock-free ring buffer in **Go** that flushes compressed batches every 250ms into **ClickHouse**. Tail-based adaptive sampling preserves 100% of error and high-latency traces while cutting storage costs by 78%.`
          : `For **Pulse Edge Telemetry**, I designed a real-time observability pipeline handling **1.8M events/min** at a 78% lower ingest cost—giving AI teams a 60fps live view into worker latency and failures.`,
      matchedProject: project,
      latencyMs: 16,
      sources: [
        {
          id: "src-3",
          title: "Pulse Edge Telemetry — Spec",
          file: project.sourceFile,
          category: "project",
          excerpt:
            "Lock-free Go ring buffer batching spans every 250ms into ClickHouse with tail-based error sampling.",
          score: 0.95,
          projectId: project.id,
        },
        {
          id: "src-4",
          title: "Infrastructure Cost Audit",
          file: "docs/experience/infra-notes.md",
          category: "experience",
          excerpt:
            "Reduced monthly observability spend by 78% while maintaining 100% trace retention on failed requests.",
          score: 0.86,
        },
      ],
    };
  }

  if (q.includes("synth") || q.includes("canvas") || q.includes("ui") || q.includes("generative")) {
    const project = PROJECTS[2];
    return {
      answer: `**Synth Canvas UI** is a generative UI runtime that maps Zod-validated agent tool calls directly to interactive React components—like the workspace you’re looking at right now. It eliminated static walls of chat text and was adopted across 12 product teams.`,
      matchedProject: project,
      latencyMs: 15,
      sources: [
        {
          id: "src-5",
          title: "Synth Canvas UI — Overview",
          file: project.sourceFile,
          category: "project",
          excerpt:
            "Schema-validated tool outputs map deterministically to typed interactive React cards with 110ms first paint.",
          score: 0.94,
          projectId: project.id,
        },
      ],
    };
  }

  if (q.includes("contact") || q.includes("availab") || q.includes("hire") || q.includes("work together")) {
    return {
      answer: `I'm currently **available for Senior & Founding Engineer roles** (full-time or high-impact advisory). I specialize in taking AI-native products from 0→1—owning everything from RAG/agent pipelines to the frontend craft. You can reach me directly via email at **hello@aaravmehta.dev** or connect on GitHub and LinkedIn.`,
      latencyMs: 12,
      sources: [
        {
          id: "src-6",
          title: "Availability & Contact",
          file: "docs/bio/profile.md",
          category: "bio",
          excerpt:
            "Open to Senior / Founding Engineer roles building AI systems, developer tools, and high-craft web interfaces.",
          score: 0.97,
        },
      ],
    };
  }

  if (q.includes("stack") || q.includes("skill") || q.includes("trade-off")) {
    return {
      answer: `My core stack centers on **TypeScript, Next.js, React 19, and Tailwind** on the product surface, paired with **Python / Go, PostgreSQL (pgvector), ClickHouse, and LLM/RAG orchestration** under the hood. I optimize for low-latency feedback loops, strict type safety, and minimal infrastructure bloat.`,
      matchedProject: PROJECTS[0],
      latencyMs: 14,
      sources: [
        {
          id: "src-7",
          title: "Core Stack & Engineering Philosophy",
          file: "docs/bio/stack.md",
          category: "experience",
          excerpt:
            "Primary stack: TypeScript, Next.js, React 19, Go, pgvector, ClickHouse. Focus on sub-100ms UI and grounded AI.",
          score: 0.93,
        },
      ],
    };
  }

  // Default / 30s pitch / 0->1
  const pitchByLens: Record<AudienceLens, string> = {
    recruiter: `I’m **Aarav Mehta**, an AI Systems & Product Engineer with 5+ years shipping production web apps and LLM infrastructure. Most recently, I built **Nexus RAG Engine** (cutting hallucinations by 64%) and **Pulse Telemetry** (1.8M events/min). I bridge deep backend AI reliability with crisp, high-craft UI.`,
    founder: `I’m a **0→1 Product & AI Engineer** who can own the entire loop: designing the UX, shipping the Next.js frontend, and engineering the RAG/agent backend so it doesn’t break in production. I move fast without leaving behind fragile demos.`,
    engineer: `I build **low-latency AI systems and generative interfaces**. My focus is where retrieval quality (hybrid vector + BM25, evals, streaming) meets frontend craft (WebGL, optimistic UI, strict schemas). Everything here is designed to be verifiable, fast, and clean.`,
  };

  return {
    answer: pitchByLens[lens],
    matchedProject: PROJECTS[0],
    latencyMs: 14,
    sources: [
      {
        id: "src-8",
        title: "Executive Summary",
        file: "docs/bio/summary.md",
        category: "bio",
        excerpt:
          "5+ years building full-stack AI systems, observability pipelines, and interactive developer/consumer interfaces.",
        score: 0.94,
      },
      {
        id: "src-9",
        title: "Nexus RAG Engine",
        file: PROJECTS[0].sourceFile,
        category: "project",
        excerpt: PROJECTS[0].outcome,
        score: 0.88,
        projectId: PROJECTS[0].id,
      },
    ],
  };
}
