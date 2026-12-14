"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import WorkflowEditor from "@/components/workflow/WorkflowEditor";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { fetchWorkflow, saveWorkflow } from "@/store/workflowSlice";
import { runWorkflow } from "@/store/executionSlice";
import { WorkflowNode, WorkflowEdge } from "@/lib/types";

export default function WorkflowEditorPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t } = useI18n();
  const saveRef = useRef<(() => void) | null>(null);
  const {
    currentWorkflow: wf,
    loading,
    saving,
    dirty,
  } = useAppSelector((s) => s.workflow);

  useEffect(() => {
    if (params.id) {
      dispatch(fetchWorkflow(params.id as string));
    }
  }, [dispatch, params.id]);

  const handleSave = (nodes: WorkflowNode[], edges: WorkflowEdge[]) => {
    dispatch(saveWorkflow({ id: params.id as string, nodes, edges }));
  };

  const handleRun = async (
    file: File | undefined,
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
  ) => {
    const saveResult = await dispatch(
      saveWorkflow({ id: params.id as string, nodes, edges }),
    );
    if (!saveWorkflow.fulfilled.match(saveResult)) {
      return;
    }
    dispatch(runWorkflow({ workflowId: params.id as string, file }));
  };

  if (loading && !wf) {
    return (
      <AuthGuard>
        <Navbar />
        <div className="flex h-[calc(100vh-56px)] items-center justify-center text-muted">
          {t("workflows.page.loading")}
        </div>
      </AuthGuard>
    );
  }

  if (!wf) {
    return (
      <AuthGuard>
        <Navbar />
        <div className="flex h-[calc(100vh-56px)] items-center justify-center text-muted">
          {t("workflows.page.notFound")}
        </div>
      </AuthGuard>
    );
  }

  const confirmLeave = (): boolean =>
    !dirty || window.confirm(t("workflows.editor.unsavedConfirm"));

  const handleBackWorkflows = (): void => {
    if (!confirmLeave()) {
      return;
    }
    router.push("/workflows");
  };

  const handleBackParent = (): void => {
    if (!confirmLeave()) {
      return;
    }
    saveRef.current?.();
    router.push(`/workflows/${wf.parentWorkflowId}`);
  };

  return (
    <AuthGuard>
      <div className="flex flex-col h-screen">
        <Navbar />
        <div className="flex-1 flex flex-col min-h-0">
          <div className="bg-surface-card shrink-0 border-b border-hairline-strong px-6 py-3">
            <div className="flex items-center gap-3">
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
              <h1 className="text-display text-lg text-ink">{wf.name}</h1>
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
