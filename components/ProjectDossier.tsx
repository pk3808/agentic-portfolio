"use client";

import { ArrowUpRight, GitBranch, Layers, Sparkles } from "lucide-react";
import type { ProjectItem } from "@/lib/portfolio-data";

interface ProjectDossierProps {
  project: ProjectItem;
  onDeepDive: (prompt: string) => void;
}

export function ProjectDossier({ project, onDeepDive }: ProjectDossierProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl transition-all duration-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-cyan-300/80 uppercase">
            <span>{project.index}</span>
            <span className="text-white/20">/</span>
            <span>Retrieved Dossier</span>
            <span className="text-white/20">•</span>
            <span className="text-zinc-400">{project.year}</span>
          </div>
          <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
            {project.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            {project.tagline}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            title="View Repository"
          >
            <GitBranch className="h-3.5 w-3.5" />
          </a>
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
            title="Open Live Demo"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Metrics row */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {project.metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2.5"
          >
            <div className="font-mono text-sm font-semibold text-white">
              {metric.value}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Architecture highlights */}
      <div className="mt-4">
        <div className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-zinc-400 uppercase">
          <Layers className="h-3.5 w-3.5 text-cyan-400/80" />
          <span>Architecture Notes</span>
        </div>
        <ul className="mt-2.5 space-y-2">
          {project.architecture.map((point, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-300"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-400/80" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Tech stack */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {project.stack.map((tech) => (
          <span
            key={tech}
            className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
          >
            {tech}
          </span>
        ))}
      </div>

      {/* Deep dive action */}
      <button
        type="button"
        onClick={() =>
          onDeepDive(`What were the hardest engineering trade-offs in ${project.title}?`)
        }
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 transition hover:border-cyan-400/40 hover:bg-cyan-500/15"
      >
        <Sparkles className="h-3.5 w-3.5" />
        <span>Ask about engineering trade-offs</span>
      </button>
    </div>
  );
}
