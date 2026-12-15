"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import ListErrorState from "@/components/layout/ListErrorState";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import { useToast } from "@/components/feedback/ToastProvider";
import {
  fetchWorkflows,
  createWorkflow,
  deleteWorkflow,
  clearCreateError,
} from "@/store/workflowSlice";

export default function WorkflowsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { workflows, loading, error, creating, createError } = useAppSelector(
    (s) => s.workflow,
  );
  const { t, language } = useI18n();
  const confirm = useConfirm();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    dispatch(fetchWorkflows());
  }, [dispatch]);

  const openCreate = (): void => {
    setShowCreate(true);
    dispatch(clearCreateError());
  };

  const closeCreate = (): void => {
    setShowCreate(false);
    setNewName("");
    dispatch(clearCreateError());
  };

  const handleCreate = async (): Promise<void> => {
    const trimmedName = newName.trim();
    if (creating || !trimmedName) {
      return;
    }
    const result = await dispatch(createWorkflow({ name: trimmedName }));
    if (createWorkflow.fulfilled.match(result)) {
      setShowCreate(false);
      setNewName("");
      router.push(`/workflows/${result.payload._id}`);
    }
  };

  const handleDelete = async (id: string): Promise<void> => {
    const confirmed = await confirm({
      title: t("workflows.list.deleteTitle"),
      message: t("workflows.list.confirmDelete"),
      confirmLabel: t("common.actions.delete"),
      variant: "danger",
    });
    if (!confirmed) {
      return;
    }
    const result = await dispatch(deleteWorkflow(id));
    if (deleteWorkflow.fulfilled.match(result)) {
      toast.success(t("workflows.list.deleted"));
    } else {
      toast.error(t("common.errors.delete"));
    }
  };

  return (
    <AuthGuard>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 md:pb-8 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-display text-2xl text-ink">
              {t("workflows.list.title")}
            </h1>
            <div className="mt-3 w-16 flow-line" aria-hidden="true" />
          </div>
          <button
            onClick={openCreate}
            disabled={creating}
            className="btn-primary disabled:opacity-50"
          >
            {t("workflows.list.new")}
          </button>
        </div>

        {showCreate && (
          <div className="mb-6">
            <div className="flex gap-3 rounded-lg border border-hairline-strong bg-surface-card p-4 shadow-soft">
              <input
                type="text"
                value={newName}
                disabled={creating}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    void handleCreate();
                  }
                }}
                placeholder={t("workflows.list.namePlaceholder")}
                className="flex-1 rounded-md border border-hairline-strong bg-canvas-soft px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
                autoFocus
              />
              <button
                onClick={() => void handleCreate()}
                disabled={creating}
                aria-busy={creating}
                className="btn-primary disabled:opacity-50"
              >
                {creating
                  ? t("workflows.list.creating")
                  : t("common.actions.create")}
              </button>
              <button
                onClick={closeCreate}
                disabled={creating}
                className="px-4 py-2 text-sm text-muted hover:text-ink cursor-pointer disabled:opacity-50"
              >
                {t("common.actions.cancel")}
              </button>
            </div>
            {createError && (
              <p role="alert" className="mt-2 text-sm text-semantic-error">
                {t("workflows.list.createError")}
              </p>
            )}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">
            {t("workflows.list.loading")}
          </div>
        ) : error ? (
          <ListErrorState onRetry={() => dispatch(fetchWorkflows())} />
        ) : workflows.length === 0 ? (
          <div className="rounded-lg border border-hairline-strong bg-surface-card py-12 text-center shadow-soft">
            <p className="mb-4 text-sm text-body">
              {t("workflows.list.empty")}
            </p>
            <button onClick={openCreate} className="btn-primary">
              {t("workflows.list.emptyCta")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {workflows.map((wf) => (
              <article
                key={wf._id}
                className="relative rounded-lg border border-hairline-strong bg-surface-card p-5 shadow-soft transition hover:border-primary/40"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-display text-base text-ink">
                      <Link
                        href={`/workflows/${wf._id}`}
                        className="cursor-pointer rounded after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-primary/40"
                      >
                        {wf.name}
                      </Link>
                    </h3>
                    <p className="mt-1 text-sm text-body">
                      {t(
                        wf.nodes.length === 1
                          ? "workflows.list.nodesCount.one"
                          : "workflows.list.nodesCount.other",
                        { count: wf.nodes.length },
                      )}{" "}
                      ·{" "}
                      {t(
                        wf.edges.length === 1
                          ? "workflows.list.edgesCount.one"
                          : "workflows.list.edgesCount.other",
                        { count: wf.edges.length },
                      )}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {t("workflows.list.updatedAt", {
                        date: new Date(wf.updatedAt).toLocaleDateString(
                          language,
                        ),
                      })}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex gap-3">
                  <Link
                    href={`/workflows/${wf._id}`}
                    aria-label={t("workflows.list.openNamed", {
                      name: wf.name,
                    })}
                    className="relative z-10 cursor-pointer rounded text-xs text-link hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {t("workflows.list.open")}
                  </Link>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleDelete(wf._id);
                    }}
                    aria-label={t("workflows.list.deleteNamed", {
                      name: wf.name,
                    })}
                    className="relative z-10 cursor-pointer rounded text-xs text-semantic-error hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    {t("common.actions.delete")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
