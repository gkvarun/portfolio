import React, { useEffect } from 'react';
import { ArrowUpRight, ExternalLink, X } from 'lucide-react';
import { ProjectEntry, StampDefinition } from '../data/passportData';
import { PassportStampGraphic } from './PassportEmblems';

interface ProjectDossierModalProps {
  project: ProjectEntry | null;
  onClose: () => void;
}

export const ProjectDossierModal: React.FC<ProjectDossierModalProps> = ({
  project,
  onClose,
}) => {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-title"
    >
      <div
        className="relative w-full max-w-xl rounded-[12px] border border-white/15 bg-[#12161B] p-6 shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono-passport text-[11px] tracking-[0.18em] text-[#7FE0BE]">
              PASSPORT VISA · SPREAD 0{project.spreadNumber}
            </p>
            <h3
              id="dossier-title"
              className="font-display-passport mt-1 text-3xl font-bold tracking-tight text-[#F2EFE9]"
            >
              {project.title}
            </h3>
            <p className="mt-1.5 text-xs text-[#9AA3AF]">
              <span>{project.classification}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span>{project.language}</span>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="font-mono-passport">Updated {project.updatedAt}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dossier"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#DDE3DF] transition-colors hover:border-white/40 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-sm leading-relaxed text-[#D8D4CB]">{project.summary}</p>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <p className="font-mono-passport text-[10px] tracking-[0.16em] text-[#8A949E]">
              ARCHITECTURE & SCOPE
            </p>
            <ul className="space-y-2 text-xs leading-relaxed text-[#C2BEB5]">
              {project.details.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono-passport mt-0.5 text-[10px] text-[#7FE0BE]">
                    0{i + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <span className="font-mono-passport text-xs text-[#9AA3AF]">{project.metrics}</span>

            <div className="flex items-center gap-3">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F2EFE9] transition-colors hover:border-white/45"
                >
                  <span>Visit Live Site</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#3847D9] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4958E8]"
              >
                <span>Open Repository</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StampInspectorModalProps {
  stamp: StampDefinition | null;
  projects: ProjectEntry[];
  onClose: () => void;
  onJumpToProject: (project: ProjectEntry) => void;
  onUseInInkPad: (stamp: StampDefinition) => void;
}

export const StampInspectorModal: React.FC<StampInspectorModalProps> = ({
  stamp,
  projects,
  onClose,
  onJumpToProject,
  onUseInInkPad,
}) => {
  useEffect(() => {
    if (!stamp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stamp, onClose]);

  if (!stamp) return null;

  const linkedProject = projects.find((p) => p.id === stamp.projectId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="stamp-inspector-title"
    >
      <div
        className="relative w-full max-w-md rounded-[12px] border border-white/15 bg-[#12161B] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close stamp inspector"
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#DDE3DF] hover:border-white/45"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <PassportStampGraphic stamp={stamp} uvActive rotation={-4} />

          <p className="font-mono-passport mt-4 text-[10px] tracking-[0.2em] text-[#7FE0BE]">
            PASSPORT SEAL · {stamp.portCode}
          </p>
          <h3
            id="stamp-inspector-title"
            className="font-display-passport mt-1 text-2xl font-bold text-[#F2EFE9]"
          >
            {stamp.title}
          </h3>
          <p className="mt-1 text-xs text-[#A5B2AB]">
            {stamp.subtitle} · Issued {stamp.issueDate}
          </p>
          <p className="font-mono-passport mt-3 rounded border border-sky-400/25 bg-sky-500/10 px-3 py-1.5 text-[10px] tracking-wider text-sky-300">
            UV SIGNATURE: {stamp.uvMessage}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => {
              onUseInInkPad(stamp);
              onClose();
            }}
            className="rounded-[6px] border border-[#7FE0BE]/45 px-3.5 py-2 text-xs font-medium text-[#7FE0BE] hover:bg-[#7FE0BE]/10"
          >
            Load Into Ink Pad
          </button>

          {linkedProject && (
            <button
              type="button"
              onClick={() => {
                onJumpToProject(linkedProject);
                onClose();
              }}
              className="rounded-[6px] bg-[#3847D9] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4958E8]"
            >
              View {linkedProject.repoName}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
