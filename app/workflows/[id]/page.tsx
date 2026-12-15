"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import WorkflowEditor from "@/components/workflow/WorkflowEditor";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import {
  clearCurrentWorkflow,
  fetchWorkflow,
  saveWorkflow,
} from "@/store/workflowSlice";
import { runWorkflow } from "@/store/executionSlice";
import { WorkflowNode, WorkflowEdge } from "@/lib/types";

export default function WorkflowEditorPage() {
  const params = useParams();
  const workflowId = params.id ? String(params.id) : "";

  return <WorkflowEditorScreen key={workflowId} workflowId={workflowId} />;
}

function WorkflowEditorScreen({ workflowId }: { workflowId: string }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const confirm = useConfirm();
  const saveRef = useRef<(() => void) | null>(null);
  const {
    currentWorkflow: wf,
    activeWorkflowId,
    loadError,
    loadErrorStatus,
    saving,
    dirty,
  } = useAppSelector((s) => s.workflow);

  useEffect(() => {
    if (!workflowId) {
      return;
    }
    dispatch(fetchWorkflow(workflowId));
    return () => {
      dispatch(clearCurrentWorkflow());
    };
  }, [dispatch, workflowId]);

  const handleSave = (nodes: WorkflowNode[], edges: WorkflowEdge[]): void => {
    if (!wf || wf._id !== workflowId) {
      return;
    }
    dispatch(saveWorkflow({ id: wf._id, nodes, edges }));
  };

  const handleRun = async (
    file: File | undefined,
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
  ): Promise<void> => {
    if (!wf || wf._id !== workflowId) {
      return;
    }
    const saveResult = await dispatch(
      saveWorkflow({ id: wf._id, nodes, edges }),
    );
    if (!saveWorkflow.fulfilled.match(saveResult)) {
      return;
    }
    dispatch(runWorkflow({ workflowId: wf._id, file }));
  };

  if (activeWorkflowId === workflowId && loadError !== null) {
    return (
      <AuthGuard>
        <Navbar />
        <div className="flex h-[calc(100vh-56px)] flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-base text-ink">
            {loadErrorStatus === 404
              ? t("workflows.page.notFound")
              : t("workflows.page.loadError")}
          </p>
          {loadErrorStatus !== 404 && loadError && (
            <p className="text-sm text-semantic-error">{loadError}</p>
          )}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => dispatch(fetchWorkflow(workflowId))}
              className="btn-primary"
            >
              {t("common.retry")}
            </button>
            <button
              type="button"
              onClick={() => router.push("/workflows")}
              className="btn-secondary"
            >
              {t("workflows.page.backWorkflows")}
            </button>
          </div>
        </div>
      </AuthGuard>
    );
  }

  if (!wf || wf._id !== workflowId || activeWorkflowId !== workflowId) {
    return (
      <AuthGuard>
        <Navbar />
        <div
          className="flex h-[calc(100vh-56px)] items-center justify-center text-muted"
          aria-busy="true"
        >
          {t("workflows.page.loading")}
        </div>
      </AuthGuard>
    );
  }

  const confirmLeave = async (): Promise<boolean> => {
    if (!dirty) {
      return true;
    }
    return confirm({
      title: t("workflows.editor.unsavedChanges"),
      message: t("workflows.editor.unsavedConfirm"),
      confirmLabel: t("common.feedback.leave"),
      variant: "danger",
    });
  };

  const handleBackWorkflows = async (): Promise<void> => {
    if (!(await confirmLeave())) {
      return;
    }
    router.push("/workflows");
  };

  const handleBackParent = async (): Promise<void> => {
    if (!(await confirmLeave())) {
      return;
    }
    saveRef.current?.();
    router.push(`/workflows/${wf.parentWorkflowId}`);
  };

  return (
    <AuthGuard>
      <div className="flex h-dvh flex-col pb-[calc(3.5rem_+_env(safe-area-inset-bottom))] md:h-screen md:pb-0">
        <Navbar />
        <div className="flex-1 flex flex-col min-h-0">
          <div className="bg-surface-card shrink-0 border-b border-hairline-strong px-6 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                onClick={handleBackWorkflows}
                className="text-sm text-link hover:underline cursor-pointer"
              >
                {t("workflows.page.backWorkflows")}
              </button>
              {wf.parentWorkflowId && (
                <button
                  onClick={handleBackParent}
                  className="text-sm text-link hover:underline cursor-pointer"
                >
                  {t("workflows.page.backParent")}
                </button>
              )}
              <h1 className="min-w-0 break-words text-display text-lg text-ink">
                {wf.name}
              </h1>
            </div>
          </div>
          <WorkflowEditor
            key={wf._id}
            workflowId={wf._id}
            initialNodes={wf.nodes}
            initialEdges={wf.edges}
            parentWorkflowId={wf.parentWorkflowId}
            onRegisterSave={(save) => {
              saveRef.current = save;
            }}
            onSave={handleSave}
            onRun={handleRun}
            saving={saving}
            onWorkflowUpdated={() => dispatch(fetchWorkflow(wf._id))}
          />
        </div>
      </div>
    </AuthGuard>
  );
}
