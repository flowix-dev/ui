"use client";

import { useI18n } from "@/lib/i18n/LanguageProvider";
import type { LocalizedText } from "@/lib/types";

export type PaletteNode = {
  _id: string;
  fnKey: string;
  name: string;
  title?: LocalizedText;
  category: string;
};

export type PaletteDragData = {
  fnKey: string;
  defName: string;
  defId: string;
};

interface NodePaletteProps {
  titleId?: string;
  search: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  categoryLabel: (category: string) => string;
  filteredByCategory: (category: string) => PaletteNode[];
  closedCategories: Set<string>;
  onToggleCategory: (category: string) => void;
  onAddNode: (def: PaletteNode) => void;
  onDragStartNode: (payload: PaletteDragData) => void;
  onDragEndNode: () => void;
  onClose?: () => void;
  closeLabel?: string;
}

export default function NodePalette({
  titleId,
  search,
  onSearchChange,
  categories,
  categoryLabel,
  filteredByCategory,
  closedCategories,
  onToggleCategory,
  onAddNode,
  onDragStartNode,
  onDragEndNode,
  onClose,
  closeLabel,
}: NodePaletteProps) {
  const { t, localized } = useI18n();

  const title = (
    <h3
      id={titleId}
      className="text-display text-xs uppercase tracking-wide text-muted"
    >
      {t("workflows.editor.nodes")}
    </h3>
  );

  return (
    <>
      {onClose && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-hairline px-4 py-1.5">
          {title}
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            title={closeLabel}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition hover:bg-surface-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      )}
      <div
        className="min-h-0 flex-1 overflow-y-auto p-4"
        onWheel={(e) => e.stopPropagation()}
      >
        {!onClose && <div className="mb-3">{title}</div>}
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("workflows.editor.searchNodes")}
          className="mb-3 w-full rounded-md border border-hairline-strong bg-surface-card px-2.5 py-1.5 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {categories.map((category) => {
          const defs = filteredByCategory(category);
          if (defs.length === 0) {
            return null;
          }
          const open = !closedCategories.has(category);
          return (
            <div key={`${category}-${search}`} className="mb-2">
              <button
                type="button"
                onClick={() => onToggleCategory(category)}
                className="flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-muted transition hover:text-ink"
              >
                <span>{categoryLabel(category)}</span>
                <span className="flex items-center gap-1.5">
                  <span className="rounded bg-surface-strong px-1 font-mono text-[0.625rem]">
                    {defs.length}
                  </span>
                  <span
                    className={`transition-transform ${open ? "rotate-90" : ""}`}
                  >
                    ›
                  </span>
                </span>
              </button>
              {open && (
                <div className="mt-1 space-y-1.5">
                  {defs.map((def) => {
                    const name = localized(def.title) || def.name;
                    return (
                      <button
                        key={`${def._id}-${search}`}
                        type="button"
                        draggable
                        data-def-id={def._id}
                        data-fn-key={def.fnKey}
                        data-def-name={name}
                        title={`${def.fnKey} ${def._id}`}
                        aria-label={t("workflows.editor.addNode", { name })}
                        onClick={() => onAddNode(def)}
                        onDragStart={(e) => {
                          const el = e.currentTarget;
                          const id = el.getAttribute("data-def-id") ?? def._id;
                          const fnKey =
                            el.getAttribute("data-fn-key") ?? def.fnKey;
                          const dragName =
                            el.getAttribute("data-def-name") ??
                            localized(def.title) ??
                            def.name;
                          const payload = JSON.stringify({
                            defId: id,
                            fnKey,
                          });
                          onDragStartNode({
                            fnKey,
                            defName: dragName,
                            defId: id,
                          });
                          e.dataTransfer.setData("text/plain", id);
                          e.dataTransfer.setData("application/json", payload);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={onDragEndNode}
                        className="block w-full cursor-grab rounded-md border border-hairline-strong bg-surface-card p-3 text-left text-sm transition hover:border-primary/50 hover:bg-surface-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 active:cursor-grabbing"
                      >
                        <span className="block font-medium text-ink">
                          {name}
                        </span>
                        <span className="block text-xs text-muted">
                          {def.fnKey}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
