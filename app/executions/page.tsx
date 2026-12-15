"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import AuthGuard from "@/components/layout/AuthGuard";
import ListErrorState from "@/components/layout/ListErrorState";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import { fetchUserExecutions } from "@/store/executionSlice";

const EXECUTIONS_PAGE_SIZE = 20;

export default function ExecutionsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t, language } = useI18n();
  const { executions, total, loading, error } = useAppSelector(
    (s) => s.execution,
  );
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    dispatch(
      fetchUserExecutions({
        page: currentPage,
        limit: EXECUTIONS_PAGE_SIZE,
      }),
    );
  }, [dispatch, currentPage]);

  const totalPages = Math.ceil(total / EXECUTIONS_PAGE_SIZE);

  const statusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-semantic-success/10 text-semantic-success";
      case "failed":
        return "bg-semantic-error/10 text-semantic-error";
      case "running":
        return "bg-accent-warning/10 text-accent-warning";
      case "pending":
        return "bg-surface-strong text-body";
      case "cancelled":
        return "bg-surface-strong text-body";
      default:
        return "bg-surface-strong text-body";
    }
  };

  return (
    <AuthGuard>
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 md:pb-8 lg:px-8">
        <h1 className="text-display text-2xl text-ink">
          {t("executions.list.title")}
        </h1>
        <div className="mt-3 w-16 flow-line" aria-hidden="true" />

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">
            {t("executions.list.loading")}
          </div>
        ) : error ? (
          <ListErrorState
            onRetry={() =>
              dispatch(
                fetchUserExecutions({
                  page: currentPage,
                  limit: EXECUTIONS_PAGE_SIZE,
                }),
              )
            }
          />
        ) : executions.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted">
            {t("executions.list.empty")}
          </div>
        ) : (
          <>
            <div className="mt-6 overflow-hidden rounded-lg border border-hairline-strong bg-surface-card shadow-soft">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[40rem]">
                  <caption className="sr-only">
                    {t("executions.list.table.caption")}
                  </caption>
                  <thead>
                    <tr className="border-b border-hairline bg-canvas-soft">
                      <th
                        scope="col"
                        className="px-6 py-3 text-left text-sm font-medium text-muted"
                      >
                        {t("executions.list.table.workflow")}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-left text-sm font-medium text-muted"
                      >
                        {t("executions.list.table.status")}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-left text-sm font-medium text-muted"
                      >
                        {t("executions.list.table.start")}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-left text-sm font-medium text-muted"
                      >
                        {t("executions.list.table.duration")}
                      </th>
                      <th
                        scope="col"
                        className="px-6 py-3 text-left text-sm font-medium text-muted"
                      >
                        {t("executions.list.table.trigger")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {executions.map((exec) => {
                      const rawWorkflowId: unknown = exec.workflowId;
                      const workflowName =
                        typeof rawWorkflowId === "object" &&
                        rawWorkflowId !== null
                          ? (rawWorkflowId as { name: string }).name
                          : t("dashboard.recent.workflowFallback");
                      return (
                        <tr
                          key={exec._id}
                          className="cursor-pointer hover:bg-canvas-soft"
                          onClick={() => router.push(`/executions/${exec._id}`)}
                        >
                          <td className="px-6 py-4 text-sm font-medium text-ink">
                            <span
                              className="block max-w-56 truncate"
                              title={workflowName}
                            >
                              {workflowName}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(exec.status)}`}
                            >
                              {t(`common.statusLabels.${exec.status}`)}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-body">
                            {new Date(exec.startedAt).toLocaleString(language)}
                          </td>
                          <td className="px-6 py-4 text-sm text-body">
                            {exec.duration
                              ? `${(exec.duration / 1000).toFixed(1)}s`
                              : "-"}
                          </td>
                          <td className="px-6 py-4 text-sm text-body">
                            {t(`executions.triggers.${exec.triggerType}`)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  className="btn-secondary disabled:opacity-50"
                >
                  {t("executions.list.pagination.previous")}
                </button>
                <span className="text-sm text-muted">
                  {t("executions.list.pagination.page", {
                    current: currentPage,
                    total: totalPages,
                  })}
                </span>
                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  className="btn-secondary disabled:opacity-50"
                >
                  {t("executions.list.pagination.next")}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </AuthGuard>
  );
}
