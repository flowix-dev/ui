"use client";

import { Fragment } from "react";
import { useI18n } from "@/lib/i18n/LanguageProvider";

interface WorkflowNodeMock {
  id: string;
  dot: string;
  accent: string;
}

const NODES: WorkflowNodeMock[] = [
  {
    id: "trigger",
    dot: "bg-semantic-success",
    accent: "text-semantic-success",
  },
  {
    id: "http",
    dot: "bg-link",
    accent: "text-link",
  },
  {
    id: "ai",
    dot: "bg-accent-preview",
    accent: "text-accent-preview",
  },
  {
    id: "notification",
    dot: "bg-accent-warning",
    accent: "text-accent-warning",
  },
];

function NodeCard({ node }: { node: WorkflowNodeMock }) {
  const { t } = useI18n();

  return (
    <div className="flex w-60 items-center gap-3 rounded-md border border-hairline-strong bg-surface-card px-3 py-2.5 text-left shadow-soft sm:w-64 lg:w-72">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface-strong ${node.accent}`}
      >
        <span className={`h-2 w-2 rounded-full ${node.dot}`} />
      </span>
      <div className="min-w-0">
        <p className="text-[0.625rem] font-semibold uppercase tracking-[0.055rem] text-muted">
          {t(`marketing.workflowEditor.nodes.${node.id}.kind`)}
        </p>
        <p className="truncate text-xs font-medium text-ink">
          {t(`marketing.workflowEditor.nodes.${node.id}.title`)}
        </p>
      </div>
    </div>
  );
}

export default function WorkflowEditorMock() {
  return (
    <div className="flex h-64 items-center justify-center bg-canvas-soft lg:h-72">
      <div className="space-y-3">
        {NODES.map((node, index) => (
          <Fragment key={node.id}>
            <NodeCard node={node} />
            {index < NODES.length - 1 && (
              <div className="mx-auto h-3 w-px bg-hairline-strong" />
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
