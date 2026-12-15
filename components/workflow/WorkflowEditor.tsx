"use client";

import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  type NodeTypes,
  type NodeProps,
  addEdge,
  MarkerType,
  Handle,
  Position,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";
import { useRouter } from "next/navigation";
import { WorkflowNode, WorkflowEdge, LocalizedText } from "@/lib/types";
import api, {
  nodeDefinitionsApi,
  workflowCrudApi,
  workflowApi,
  assistantsApi,
} from "@/lib/api";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { useI18n } from "@/lib/i18n/LanguageProvider";
import {
  fetchExecution,
  setExecutionRunning,
  updateExecutionStatus,
} from "@/store/executionSlice";
import { markWorkflowDirty, resetWorkflowDirty } from "@/store/workflowSlice";
import { useUnsavedChangesGuard } from "@/lib/useUnsavedChangesGuard";
import { useToast } from "@/components/feedback/ToastProvider";
import { useConfirm } from "@/components/feedback/ConfirmProvider";
import {
  DESKTOP_MEDIA_QUERY,
  MOBILE_MEDIA_QUERY,
  useMediaQuery,
} from "@/lib/useMediaQuery";
import ExecutionSidebar from "./ExecutionSidebar";
import WorkflowChat from "./WorkflowChat";
import SaveStatusBar from "./SaveStatusBar";
import EditorDrawer from "./EditorDrawer";
import NodePalette, {
  type PaletteDragData,
  type PaletteNode,
} from "./NodePalette";

interface WorkflowEditorProps {
  workflowId: string;
  initialNodes: WorkflowNode[];
  initialEdges: WorkflowEdge[];
  parentWorkflowId?: string;
  onWorkflowUpdated?: () => void;
  onRegisterSave?: (save: () => void) => void;
  onSave: (nodes: WorkflowNode[], edges: WorkflowEdge[]) => void;
  onRun: (
    file: File | undefined,
    nodes: WorkflowNode[],
    edges: WorkflowEdge[],
  ) => void;
  saving: boolean;
}

type SelectOption = string | { value: string; label: string };

type PortDef = {
  key: string;
  type: string;
  input?: string;
  options?: SelectOption[];
  required?: boolean;
  defaultValue?: unknown;
  description?: LocalizedText;
};

type NodeDef = {
  _id: string;
  fnKey: string;
  name: string;
  title?: LocalizedText;
  description?: LocalizedText;
  category: string;
  inputs: PortDef[];
  outputs: PortDef[];
  config: Record<string, unknown>;
};

const TYPE_LABELS: Record<string, string> = {
  string: "text",
  number: "number",
  boolean: "boolean",
  object: "object",
  "number[]": "number[]",
  "any[]": "any[]",
  json: "json",
  image: "image",
  file: "file",
  audio: "audio",
  credentials: "credentials",
  any: "any",
};

function TypeBadge({ type }: { type: string }) {
  return (
    <span className="rounded bg-surface-strong px-1 font-mono text-[9px] uppercase tracking-wide text-muted">
      {TYPE_LABELS[type] ?? type}
    </span>
  );
}

function isArrayType(type: string): boolean {
  return type === "number[]" || type === "any[]";
}

function isTypeCompatible(
  sourceType: string | undefined,
  targetType: string | undefined,
): boolean {
  if (!sourceType || !targetType) {
    return false;
  }
  if (sourceType === "any" || targetType === "any") {
    return true;
  }
  if (sourceType === targetType) {
    return true;
  }
  if (sourceType === "number" && targetType === "string") {
    return true;
  }
  if (
    sourceType === "json" &&
    (targetType === "object" || isArrayType(targetType))
  ) {
    return true;
  }
  if (
    (sourceType === "object" || isArrayType(sourceType)) &&
    targetType === "json"
  ) {
    return true;
  }
  if (isArrayType(sourceType)) {
    return targetType !== "file" && targetType !== "credentials";
  }
  if (isArrayType(targetType)) {
    return sourceType === "string";
  }
  return false;
}

function parseCaseList(text: string): string[] {
  const values: string[] = [];
  let current = "";
  let quote: string | null = null;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote) {
        quote = null;
      } else {
        current += char;
      }
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ",") {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  values.push(current);

  return values.map((item) => item.trim()).filter((item) => item !== "");
}

function parseSwitchCases(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw;
  }
  if (typeof raw !== "string") {
    return [];
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // ignore
    }
  }
  return parseCaseList(trimmed);
}

const CREDENTIAL_POLL_INTERVAL_MS = 2000;
const CREDENTIAL_POLL_TIMEOUT_MS = 300000;
const NODE_CENTER_OFFSET_X = 100;
const NODE_CENTER_OFFSET_Y = 40;
const CLICK_ADD_CASCADE_STEP = 24;
const CLICK_ADD_CASCADE_WRAP = 8;

type NodeCreationSource = {
  def: NodeDef | undefined;
  defId: string;
  fallbackName?: string;
  fallbackFnKey?: string;
};

type FlowPosition = {
  x: number;
  y: number;
};

function CredentialsButton({
  provider,
  value,
  onChange,
}: {
  provider: string;
  value?: unknown;
  onChange?: (v: string) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [connected, setConnected] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runIdRef = useRef(0);

  const refresh = useCallback(() => {
    api
      .get(`/credentials/${provider}`)
      .then(({ data }) => {
        setConnected(!!data.connected);
        setEmail(data.email ?? null);
        if (data.connected && !value && onChange) onChange(provider);
      })
      .catch(() => setConnected(false));
  }, [provider, value, onChange]);

  const stopPolling = useCallback(() => {
    runIdRef.current += 1;
    if (pollTimerRef.current !== null) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (timeoutTimerRef.current !== null) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (connected && !value && onChange) onChange(provider);
  }, [connected, value, onChange, provider]);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const handleClick = async () => {
    stopPolling();
    const runId = runIdRef.current;
    setBusy(true);
    try {
      const { data } = await api.get(`/credentials/${provider}/auth`);
      if (runIdRef.current !== runId) return;
      window.open(
        data.url,
        "_blank",
        "width=620,height=720,noopener,noreferrer",
      );
      timeoutTimerRef.current = setTimeout(() => {
        if (runIdRef.current !== runId) return;
        stopPolling();
        setBusy(false);
        toast.info(t("workflows.editor.popupBlocked"));
      }, CREDENTIAL_POLL_TIMEOUT_MS);
      pollTimerRef.current = setInterval(() => {
        if (runIdRef.current !== runId) return;
        void api
          .get(`/credentials/${provider}`)
          .then(({ data: status }) => {
            if (runIdRef.current !== runId || !status.connected) return;
            stopPolling();
            setConnected(true);
            setEmail(status.email ?? null);
            setBusy(false);
            if (onChange) onChange(provider);
          })
          .catch((error: unknown) => {
            if (runIdRef.current !== runId) return;
            stopPolling();
            setBusy(false);
            toast.error(
              error instanceof Error
                ? error.message
                : t("common.errors.generic"),
            );
          });
      }, CREDENTIAL_POLL_INTERVAL_MS);
    } catch (error) {
      if (runIdRef.current !== runId) return;
      stopPolling();
      toast.error(
        error instanceof Error ? error.message : t("common.errors.generic"),
      );
      setBusy(false);
    }
  };

  if (connected) {
    return (
      <span
        className="block truncate rounded-md border border-hairline-strong bg-canvas-soft px-2 py-1 text-xs font-medium text-ink"
        title={email ?? t("common.actions.connected")}
      >
        ✓ {email ?? t("common.actions.connected")}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="w-full cursor-pointer rounded-md border border-dashed border-hairline-strong bg-canvas-soft px-2 py-1 text-xs font-medium text-body transition hover:border-primary/50 hover:bg-surface-strong"
    >
      {busy
        ? t("workflows.editor.connecting")
        : t("workflows.editor.connectProvider", { provider })}
    </button>
  );
}

function renderWidget(
  port: PortDef,
  value: unknown,
  onChange: (value: unknown) => void,
) {
  const stringValue = (value as string) ?? "";
  if (port.input === "textarea") {
    return (
      <textarea
        rows={2}
        value={stringValue}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded border border-hairline px-1 py-0.5 text-xs text-ink"
      />
    );
  }
  if (port.input === "select") {
    return (
      <select
        value={stringValue}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-hairline bg-surface-card px-1 py-0.5 text-xs text-ink"
      >
        {(port.options ?? []).map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const label = typeof option === "string" ? option : option.label;
          return (
            <option key={value} value={value}>
              {label}
            </option>
          );
        })}
      </select>
    );
  }
  if (port.input === "none") {
    return <span className="text-[10px] text-muted">—</span>;
  }
  if (
    port.input === "number" ||
    (port.input == null && port.type === "number")
  ) {
    return (
      <input
        type="number"
        value={(value as string | number) ?? ""}
        onChange={(e) => {
          const val = e.target.value;
          onChange(val === "" ? "" : Number(val));
        }}
        className="w-full rounded border border-hairline px-1 py-0.5 text-xs text-ink"
      />
    );
  }
  return (
    <input
      type="text"
      value={stringValue}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded border border-hairline px-1 py-0.5 text-xs text-ink"
    />
  );
}

function WorkflowNodeComponent({ id, data, selected }: NodeProps) {
  const { t, localized } = useI18n();
  const label = data.label as string;
  const nodeDef = data.nodeDef as NodeDef | undefined;
  const fnKey = data.fnKey as string;
  const nodeId = String(data.nodeId ?? id);
  const onRequestDelete = data.onRequestDelete as
    ((nodeId: string) => void) | undefined;
  const deleteLabel = t("workflows.editor.deleteNode", { name: label });
  const inputValues = (data.inputValues as Record<string, unknown>) || {};
  const modelOptions = useMemo(
    () => (data.modelOptions as SelectOption[]) || [],
    [data.modelOptions],
  );
  const assistantOptions = useMemo(
    () => (data.assistantOptions as SelectOption[]) || [],
    [data.assistantOptions],
  );
  const connectedInputs =
    (data.connectedInputs as Record<string, boolean>) || {};
  const uploadedFileName = data.uploadedFileName as string | null | undefined;
  const onNodeFileSelect = data.onNodeFileSelect as
    ((file: File | null) => void) | undefined;
  const onInputChange = data.onInputChange as (
    key: string,
    value: unknown,
  ) => void;

  const inputPorts = useMemo(() => nodeDef?.inputs || [], [nodeDef]);
  const visibleInputPorts = useMemo(() => {
    const keysByNode: Record<string, Record<string, string[]>> = {
      "array.operations": {
        push: ["array", "value"],
        join: ["array", "separator"],
        filter: ["array", "expression"],
        map: ["array", "expression"],
        concat: ["array", "value"],
        slice: ["array", "start", "end"],
      },
      "text.operations": {
        split: ["text", "separator"],
        replace: ["text", "search", "replacement"],
        slice: ["text", "start", "end"],
        upper: ["text"],
        lower: ["text"],
        trim: ["text"],
      },
      "object.operations": {
        merge: ["object1", "object2"],
        set: ["object", "key", "value"],
      },
      "google.docs": {
        create: ["credentials", "title", "content"],
        list: ["credentials"],
        read: ["credentials", "documentId"],
        update: ["credentials", "documentId", "find", "replacement"],
      },
      "google.sheets": {
        append: ["credentials", "spreadsheetId", "sheetName", "values"],
        read: ["credentials", "spreadsheetId", "sheetName", "range"],
        list: ["credentials"],
        update: [
          "credentials",
          "spreadsheetId",
          "sheetName",
          "range",
          "values",
        ],
      },
      "google.slides": {
        create: ["credentials", "title"],
        list: ["credentials"],
        read: ["credentials", "presentationId"],
        update: ["credentials", "presentationId", "title"],
      },
    };
    const keysByOperation = keysByNode[fnKey];
    if (!keysByOperation) {
      return inputPorts;
    }
    const keys =
      keysByOperation[String(inputValues.operation ?? "")] ??
      inputPorts.map((port) => port.key);
    return inputPorts.filter(
      (port) =>
        keys.includes(port.key) ||
        port.key === "operation" ||
        port.key === "mode",
    );
  }, [fnKey, inputPorts, inputValues.operation]);
  const switchCases = useMemo(() => {
    if (fnKey !== "switch") return [];
    return parseSwitchCases(inputValues.cases);
  }, [fnKey, inputValues.cases]);
  const outputPorts = useMemo<PortDef[]>(() => {
    if (fnKey === "switch") {
      return [
        ...switchCases.map((_, i) => ({ key: `case${i + 1}`, type: "any" })),
        { key: "default", type: "any" },
      ];
    }
    return nodeDef?.outputs || [];
  }, [nodeDef, fnKey, switchCases]);
  const toCount = (raw: unknown, fallback: number) => {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
  };
  const dynamicPorts = useMemo(() => {
    const makePort = (key: string): PortDef => ({
      key,
      type: "any",
      input: "none",
    });
    if (fnKey === "run.workflow") {
      const inputCount = toCount(inputValues.inputCount, 1);
      const outputCount = toCount(inputValues.outputCount, 1);
      return {
        inputs: Array.from({ length: inputCount }, (_, i) =>
          makePort(`input${i + 1}`),
        ),
        outputs: Array.from({ length: outputCount }, (_, i) =>
          makePort(`output${i + 1}`),
        ),
      };
    }
    if (fnKey === "get.inputs") {
      const count = toCount(inputValues.count, 1);
      return {
        inputs: [],
        outputs: Array.from({ length: count }, (_, i) =>
          makePort(`input${i + 1}`),
        ),
      };
    }
    if (fnKey === "send.outputs") {
      const count = toCount(inputValues.count, 1);
      return {
        inputs: Array.from({ length: count }, (_, i) =>
          makePort(`output${i + 1}`),
        ),
        outputs: [],
      };
    }
    return { inputs: [] as PortDef[], outputs: [] as PortDef[] };
  }, [
    fnKey,
    inputValues.inputCount,
    inputValues.outputCount,
    inputValues.count,
  ]);
  const allInputPorts = useMemo(
    () => [...visibleInputPorts, ...dynamicPorts.inputs],
    [visibleInputPorts, dynamicPorts.inputs],
  );
  const allOutputPorts = useMemo(
    () => [...outputPorts, ...dynamicPorts.outputs],
    [outputPorts, dynamicPorts.outputs],
  );
  const effectiveInputPorts = useMemo(() => {
    if (fnKey !== "ai.chat" && fnKey !== "ai.assistant") {
      return allInputPorts;
    }
    return allInputPorts.map((port) => {
      if (
        fnKey === "ai.chat" &&
        port.key === "model" &&
        modelOptions.length > 0
      ) {
        return { ...port, options: modelOptions };
      }
      if (
        fnKey === "ai.assistant" &&
        port.key === "assistantId" &&
        assistantOptions.length > 0
      ) {
        return { ...port, options: assistantOptions };
      }
      return port;
    });
  }, [allInputPorts, fnKey, modelOptions, assistantOptions]);
  const provider =
    fnKey === "outlook.send" || fnKey === "outlook.trigger"
      ? "outlook"
      : fnKey === "gmail.send" || fnKey === "gmail.trigger"
        ? "gmail"
        : fnKey === "google.sheets" ||
            fnKey === "google.docs" ||
            fnKey === "google.slides"
          ? "google"
          : fnKey === "slack.send" || fnKey === "slack.trigger"
            ? "slack"
            : fnKey === "discord.send" || fnKey === "discord.trigger"
              ? "discord"
              : fnKey === "whatsapp.send" || fnKey === "whatsapp.trigger"
                ? "whatsapp"
                : null;

  const hasHandle = (port: PortDef) =>
    port.input !== "file" && port.input !== "credentials";

  return (
    <div
      className={`group relative min-w-[160px] rounded-lg border-2 bg-surface-card px-3 py-2 shadow-soft ${
        selected ? "border-primary" : "border-hairline-strong"
      }`}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onRequestDelete?.(nodeId);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.stopPropagation();
          }
        }}
        aria-label={deleteLabel}
        title={deleteLabel}
        className={`nodrag nopan absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md border border-hairline-strong bg-surface-card text-muted transition hover:border-semantic-error hover:text-semantic-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
          selected
            ? "opacity-100"
            : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3 w-3"
        >
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </svg>
      </button>
      <div
        className="mb-2 pr-8 text-sm font-semibold text-ink"
        title={localized(nodeDef?.description)}
      >
        {label}
      </div>

      {effectiveInputPorts.length > 0 && (
        <div className="mb-2 space-y-1">
          {effectiveInputPorts.map((port) => {
            if (port.input === "file") {
              return (
                <div key={port.key} className="mb-1">
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-hairline-strong bg-canvas-soft px-3 py-4 text-center transition hover:border-primary/50 hover:bg-surface-strong">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5 text-muted"
                    >
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                    </svg>
                    <span className="text-xs font-medium text-body">
                      {uploadedFileName || t("workflows.editor.chooseFile")}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".txt,.md,.markdown,.log,.json,.xml,.html,.css,.js,.ts,.py,.rb,.go,.java,.yaml,.yml,.sh,.sql,.ini,.tsv,.csv,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff,.tif"
                      onChange={(e) =>
                        onNodeFileSelect?.(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
              );
            }

            if (port.input === "credentials" && provider) {
              return (
                <div key={port.key} className="mb-1">
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="text-[10px] text-muted">{port.key}</span>
                    <TypeBadge type={port.type} />
                  </div>
                  <CredentialsButton
                    provider={provider}
                    value={inputValues[port.key]}
                    onChange={(v) => onInputChange(port.key, v)}
                  />
                </div>
              );
            }

            const isConnected = connectedInputs[port.key];
            return (
              <div key={port.key} className="relative flex items-center gap-2">
                {hasHandle(port) && (
                  <Handle
                    type="target"
                    position={Position.Left}
                    id={port.key}
                    className="!w-2 !h-2 !border-2 !bg-surface-card !border-hairline-strong"
                    style={{
                      position: "relative",
                      top: "auto",
                      left: "auto",
                      transform: "none",
                    }}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="truncate text-[10px] text-muted"
                      title={localized(port.description)}
                    >
                      {port.key}
                    </span>
                    <TypeBadge type={port.type} />
                  </div>
                  {isConnected ? (
                    <span className="text-[10px] text-semantic-success">
                      {t("workflows.editor.connected")}
                    </span>
                  ) : (
                    renderWidget(port, inputValues[port.key], (value) =>
                      onInputChange(port.key, value),
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {allOutputPorts.length > 0 && (
        <div className="space-y-1">
          {allOutputPorts.map((port) => (
            <div
              key={port.key}
              className="relative flex items-center justify-end gap-2"
            >
              <div className="flex items-center gap-1">
                <span
                  className="text-xs text-body"
                  title={localized(port.description)}
                >
                  {port.key}
                </span>
                <TypeBadge type={port.type} />
              </div>
              <Handle
                type="source"
                position={Position.Right}
                id={port.key}
                className="!w-2 !h-2 !border-2 !bg-surface-card !border-hairline-strong"
                style={{
                  position: "relative",
                  top: "auto",
                  right: "auto",
                  transform: "none",
                }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function buildNodeInputs(
  initialNodes: WorkflowNode[],
  previous?: Record<string, Record<string, unknown>>,
): Record<string, Record<string, unknown>> {
  const next: Record<string, Record<string, unknown>> = {};
  for (const node of initialNodes) {
    const id = String(node.id);
    next[id] = previous && id in previous ? previous[id] : { ...node.inputs };
  }
  return next;
}

function normalizeInputValue(value: unknown): unknown {
  return value === undefined || value === null || value === "" ? "" : value;
}

function inputValuesEqual(left: unknown, right: unknown): boolean {
  const normalizedLeft = normalizeInputValue(left);
  const normalizedRight = normalizeInputValue(right);
  if (normalizedLeft === normalizedRight) {
    return true;
  }
  if (
    typeof normalizedLeft === "object" &&
    normalizedLeft !== null &&
    typeof normalizedRight === "object" &&
    normalizedRight !== null
  ) {
    return JSON.stringify(normalizedLeft) === JSON.stringify(normalizedRight);
  }
  return false;
}

function isNodeConfigured(
  node: Node,
  edges: Edge[],
  nodeInputs: Record<string, Record<string, unknown>>,
  nodeDefMap: Map<string, NodeDef>,
): boolean {
  if (
    edges.some((edge) => edge.source === node.id || edge.target === node.id)
  ) {
    return true;
  }
  const def =
    (node.data.nodeDef as NodeDef | undefined) ??
    nodeDefMap.get(String(node.data.nodeDefinitionId ?? ""));
  const values =
    nodeInputs[node.id] ??
    (node.data.inputValues as Record<string, unknown> | undefined) ??
    {};
  const defaults = new Map<string, unknown>();
  for (const port of def?.inputs ?? []) {
    defaults.set(port.key, port.defaultValue);
  }
  const keys = new Set<string>([...defaults.keys(), ...Object.keys(values)]);
  for (const key of keys) {
    if (!inputValuesEqual(values[key], defaults.get(key))) {
      return true;
    }
  }
  return false;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }
  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }
  return target.closest('[contenteditable="true"]') !== null;
}

const nodeTypes: NodeTypes = {
  workflow: WorkflowNodeComponent,
};

function EditorInner({
  workflowId,
  initialNodes,
  initialEdges,
  parentWorkflowId,
  onRegisterSave,
  onSave,
  onRun,
  saving,
  onWorkflowUpdated,
}: WorkflowEditorProps) {
  const router = useRouter();
  const { t, localized } = useI18n();
  const toast = useToast();
  const confirm = useConfirm();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const reactFlowInstance = useReactFlow();
  const [nodeDefs, setNodeDefs] = useState<NodeDef[]>([]);
  const [models, setModels] = useState<Array<{ id: string; name: string }>>([]);
  const [assistants, setAssistants] = useState<
    Array<{ _id: string; name: string }>
  >([]);
  const initialNodesKey = useMemo(
    () => JSON.stringify(initialNodes),
    [initialNodes],
  );
  const [nodeInputs, setNodeInputs] = useState<
    Record<string, Record<string, unknown>>
  >(() => buildNodeInputs(initialNodes));
  const [inputsSync, setInputsSync] = useState(() => ({
    workflowId,
    nodesKey: initialNodesKey,
  }));
  if (inputsSync.workflowId !== workflowId) {
    setInputsSync({ workflowId, nodesKey: initialNodesKey });
    setNodeInputs(buildNodeInputs(initialNodes));
  } else if (inputsSync.nodesKey !== initialNodesKey) {
    setInputsSync({ workflowId, nodesKey: initialNodesKey });
    setNodeInputs((prev) => buildNodeInputs(initialNodes, prev));
  }
  const [execSidebarOpen, setExecSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [nodeFiles, setNodeFiles] = useState<Record<string, File | null>>({});
  const [nodeSearch, setNodeSearch] = useState("");
  const [closedCategories, setClosedCategories] = useState<Set<string>>(
    () => new Set(),
  );
  const dragDataRef = useRef<PaletteDragData | null>(null);
  const lastAllocatedIdRef = useRef(0);
  const clickAddCountRef = useRef(0);
  const [announcement, setAnnouncement] = useState("");
  const { running, currentExecution } = useAppSelector((s) => s.execution);
  const { dirty, saveStatus, saveError } = useAppSelector((s) => s.workflow);
  const dispatch = useAppDispatch();
  const [isDark, setIsDark] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const requestDeleteRef = useRef<(ids: string[]) => void>(() => undefined);
  const deletePendingRef = useRef(false);
  const requestDeleteNode = useCallback((id: string): void => {
    requestDeleteRef.current([id]);
  }, []);

  const confirmUnsaved = useCallback(
    (): Promise<boolean> =>
      confirm({
        title: t("workflows.editor.unsavedChanges"),
        message: t("workflows.editor.unsavedConfirm"),
        confirmLabel: t("common.feedback.leave"),
        variant: "danger",
      }),
    [confirm, t],
  );

  const navigateTo = useCallback(
    (href: string): void => {
      router.push(href);
    },
    [router],
  );

  useUnsavedChangesGuard(dirty, {
    confirm: confirmUnsaved,
    navigate: navigateTo,
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent): void => {
      if (event.matches) {
        setPaletteOpen(false);
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent): void => {
      if (event.matches && execSidebarOpen) {
        setChatOpen(false);
      }
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, [execSidebarOpen]);

  const openPalette = useCallback((): void => {
    setPaletteOpen(true);
  }, []);

  const closePalette = useCallback((): void => {
    setPaletteOpen(false);
  }, []);

  const closeExecution = useCallback((): void => {
    setExecSidebarOpen(false);
  }, []);

  const closeChat = useCallback((): void => {
    setChatOpen(false);
  }, []);

  const handleOpenExecution = useCallback((): void => {
    setExecSidebarOpen(true);
    if (isMobile) {
      setChatOpen(false);
    }
  }, [isMobile]);

  const handleToggleExecution = useCallback((): void => {
    if (execSidebarOpen) {
      setExecSidebarOpen(false);
      return;
    }
    handleOpenExecution();
  }, [execSidebarOpen, handleOpenExecution]);

  const handleToggleChat = useCallback((): void => {
    const next = !chatOpen;
    setChatOpen(next);
    if (next && isMobile) {
      setExecSidebarOpen(false);
    }
  }, [chatOpen, isMobile]);

  useEffect(() => {
    return () => {
      dispatch(resetWorkflowDirty());
    };
  }, [dispatch]);

  const handleCancelExecution = async (): Promise<void> => {
    if (!currentExecution?._id || cancelling) return;
    const confirmed = await confirm({
      title: t("workflows.editor.stop"),
      message: t("workflows.editor.stopConfirm"),
      confirmLabel: t("common.actions.stop"),
      variant: "danger",
    });
    if (!confirmed) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await workflowApi.cancelExecution(currentExecution._id);
      dispatch(setExecutionRunning(false));
      dispatch(updateExecutionStatus({ status: "cancelled" }));
      setCancelling(false);
    } catch (error) {
      setCancelling(false);
      setCancelError(
        error instanceof Error && error.message ? error.message : "",
      );
    }
  };

  useEffect(() => {
    const check = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const visibleNodeDefs = useMemo(() => {
    if (parentWorkflowId) {
      return nodeDefs;
    }
    return nodeDefs.filter(
      (def) => def.fnKey !== "get.inputs" && def.fnKey !== "send.outputs",
    );
  }, [nodeDefs, parentWorkflowId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const def of visibleNodeDefs) {
      set.add(def.category);
    }
    return [...set].sort();
  }, [visibleNodeDefs]);

  const categoryLabel = useCallback(
    (category: string) => {
      const key = `workflows.categories.${category}`;
      const value = t(key);
      return value === key ? category : value;
    },
    [t],
  );

  const toggleCategory = useCallback((category: string): void => {
    setClosedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  }, []);

  const handlePaletteDragStart = useCallback(
    (payload: PaletteDragData): void => {
      dragDataRef.current = payload;
    },
    [],
  );

  const handlePaletteDragEnd = useCallback((): void => {
    setTimeout(() => {
      dragDataRef.current = null;
    }, 100);
  }, []);

  const filteredByCategory = useCallback(
    (category: string) => {
      const query = nodeSearch.trim().toLowerCase();
      return visibleNodeDefs.filter(
        (def) =>
          def.category === category &&
          (query === "" ||
            def.name.toLowerCase().includes(query) ||
            (def.title?.en ?? "").toLowerCase().includes(query) ||
            (def.title?.es ?? "").toLowerCase().includes(query) ||
            def.fnKey.toLowerCase().includes(query)),
      );
    },
    [visibleNodeDefs, nodeSearch],
  );

  const nodeDefMap = useMemo(() => {
    const map = new Map<string, NodeDef>();
    for (const def of nodeDefs) {
      map.set(def._id, def);
    }
    return map;
  }, [nodeDefs]);

  const connectedInputs = useMemo(() => {
    const map: Record<string, Record<string, boolean>> = {};
    for (const edge of initialEdges) {
      if (!map[String(edge.targetNodeId)]) {
        map[String(edge.targetNodeId)] = {};
      }
      map[String(edge.targetNodeId)][edge.targetKey] = true;
    }
    return map;
  }, [initialEdges]);

  const modelOptions = useMemo(
    () => models.map((model) => ({ value: model.id, label: model.name })),
    [models],
  );
  const assistantOptions = useMemo(
    () =>
      assistants.map((assistant) => ({
        value: assistant._id,
        label: assistant.name,
      })),
    [assistants],
  );

  const handleNodeInputChange = useCallback(
    (nodeId: string, key: string, value: unknown) => {
      setNodeInputs((prev) => ({
        ...prev,
        [nodeId]: { ...prev[nodeId], [key]: value },
      }));
      dispatch(markWorkflowDirty());
    },
    [dispatch],
  );

  const rfNodes: Node[] = useMemo(
    () =>
      initialNodes.map((n) => {
        const def = nodeDefMap.get(n.nodeDefinitionId as string);
        return {
          id: String(n.id),
          type: "workflow",
          position: { x: n.x, y: n.y },
          data: {
            label:
              localized(def?.title) ||
              def?.name ||
              n.name ||
              t("workflows.execution.nodeFallback", { id: n.id }),
            fnKey: def?.fnKey || n.nodeDefinitionId,
            nodeDefinitionId: n.nodeDefinitionId,
            nodeId: n.id,
            nodeDef: def,
            inputValues: nodeInputs[String(n.id)] || {},
            connectedInputs: connectedInputs[String(n.id)] || {},
            modelOptions,
            assistantOptions,
            uploadedFileName: nodeFiles[String(n.id)]?.name ?? null,
            onNodeFileSelect: (file: File | null) => {
              setNodeFiles((prev) => ({
                ...prev,
                [String(n.id)]: file ?? null,
              }));
            },
            onInputChange: (key: string, value: unknown) =>
              handleNodeInputChange(String(n.id), key, value),
            onRequestDelete: requestDeleteNode,
          },
        };
      }),
    [
      initialNodes,
      nodeDefMap,
      nodeInputs,
      connectedInputs,
      nodeFiles,
      modelOptions,
      assistantOptions,
      handleNodeInputChange,
      requestDeleteNode,
      localized,
      t,
    ],
  );

  const rfEdges: Edge[] = useMemo(
    () =>
      initialEdges.map((e, i) => ({
        id: `e${i}`,
        source: String(e.sourceNodeId),
        target: String(e.targetNodeId),
        sourceHandle: e.sourceKey,
        targetHandle: e.targetKey,
        markerEnd: { type: MarkerType.ArrowClosed },
        animated: true,
      })),
    [initialEdges],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(rfNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges);

  const requestDeleteNodes = useCallback(
    async (ids: string[]): Promise<void> => {
      if (deletePendingRef.current) {
        return;
      }
      const requestedIds = new Set(ids);
      const targets = nodes.filter((node) => requestedIds.has(node.id));
      if (targets.length === 0) {
        return;
      }
      const anyConfigured = targets.some((node) =>
        isNodeConfigured(node, edges, nodeInputs, nodeDefMap),
      );
      deletePendingRef.current = true;
      try {
        if (anyConfigured) {
          const single = targets.length === 1;
          const label = targets[0].data.label as string;
          const confirmed = await confirm(
            single
              ? {
                  title: t("workflows.editor.deleteNode", { name: label }),
                  message: t("workflows.editor.confirmDeleteNode", {
                    name: label,
                  }),
                  confirmLabel: t("common.actions.delete"),
                  variant: "danger",
                }
              : {
                  title: t("workflows.editor.deleteNodesTitle"),
                  message: t("workflows.editor.confirmDeleteNodes", {
                    count: targets.length,
                  }),
                  confirmLabel: t("common.actions.delete"),
                  variant: "danger",
                },
          );
          if (!confirmed) {
            return;
          }
        }
        const removedIds = new Set(targets.map((node) => node.id));
        setNodes((current) =>
          current.filter((node) => !removedIds.has(node.id)),
        );
        setEdges((current) =>
          current.filter(
            (edge) =>
              !removedIds.has(edge.source) && !removedIds.has(edge.target),
          ),
        );
        setNodeInputs((prev) => {
          const next = { ...prev };
          for (const id of removedIds) {
            delete next[id];
          }
          return next;
        });
        setNodeFiles((prev) => {
          const next = { ...prev };
          for (const id of removedIds) {
            delete next[id];
          }
          return next;
        });
        dispatch(markWorkflowDirty());
        if (targets.length === 1) {
          const node = targets[0];
          setAnnouncement(
            t("workflows.editor.nodeDeleted", {
              name: node.data.label as string,
              id: node.id,
            }),
          );
        } else {
          setAnnouncement(
            t("workflows.editor.nodesDeleted", { count: targets.length }),
          );
        }
      } finally {
        deletePendingRef.current = false;
      }
    },
    [
      nodes,
      edges,
      nodeInputs,
      nodeDefMap,
      dispatch,
      t,
      setNodes,
      setEdges,
      confirm,
    ],
  );

  useEffect(() => {
    requestDeleteRef.current = requestDeleteNodes;
  }, [requestDeleteNodes]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Delete") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      const selectedEdgeIds = new Set(
        edges.filter((edge) => edge.selected).map((edge) => edge.id),
      );
      if (selectedEdgeIds.size > 0) {
        setEdges((current) =>
          current.filter((edge) => !selectedEdgeIds.has(edge.id)),
        );
        dispatch(markWorkflowDirty());
      }
      const selectedNodeIds = nodes
        .filter((node) => node.selected)
        .map((node) => node.id);
      if (selectedNodeIds.length > 0) {
        void requestDeleteNodes(selectedNodeIds);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [nodes, edges, requestDeleteNodes, setEdges, dispatch]);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (
        changes.some(
          (change) => change.type !== "select" && change.type !== "dimensions",
        )
      ) {
        dispatch(markWorkflowDirty());
      }
      onNodesChange(changes);
    },
    [dispatch, onNodesChange],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      if (changes.some((change) => change.type !== "select")) {
        dispatch(markWorkflowDirty());
      }
      onEdgesChange(changes);
    },
    [dispatch, onEdgesChange],
  );

  useEffect(() => {
    if (!running || !currentExecution?._id) {
      return;
    }
    const id = setInterval(() => {
      dispatch(fetchExecution(currentExecution._id));
    }, 2000);
    return () => clearInterval(id);
  }, [running, currentExecution?._id, dispatch]);

  useEffect(() => {
    nodeDefinitionsApi.list().then(({ data }) => {
      setNodeDefs(data.definitions);
    });
    api
      .get("/models")
      .then(({ data }) => setModels(data.models ?? []))
      .catch(() => {});
    assistantsApi
      .list()
      .then(({ data }) => setAssistants(data.assistants ?? []))
      .catch(() => {});
  }, []);

  const prevInitialNodesRef = useRef<string>("");
  useEffect(() => {
    const key = initialNodesKey + JSON.stringify(initialEdges);
    if (prevInitialNodesRef.current && prevInitialNodesRef.current !== key) {
      setNodes(rfNodes);
      setEdges(rfEdges);
    }
    prevInitialNodesRef.current = key;
  }, [initialNodesKey, initialEdges, rfNodes, rfEdges, setNodes, setEdges]);

  useEffect(() => {
    const nodeExecutions = currentExecution?.nodeExecutions;
    if (!nodeExecutions?.length) {
      return;
    }
    const next: Record<string, Record<string, unknown>> = {};
    for (const ne of nodeExecutions) {
      if (ne.inputData) {
        next[String(ne.nodeId)] = ne.inputData as Record<string, unknown>;
      }
    }
    if (Object.keys(next).length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      setNodeInputs((prev) => {
        const merged = { ...prev };
        for (const [nodeId, inputs] of Object.entries(next)) {
          merged[nodeId] = { ...(merged[nodeId] || {}), ...inputs };
        }
        return merged;
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [currentExecution]);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => {
        const rfNode = rfNodes.find((rn) => rn.id === n.id);
        if (!rfNode) return n;
        return {
          ...n,
          data: {
            ...n.data,
            label: rfNode.data.label,
            fnKey: rfNode.data.fnKey,
            nodeDef: rfNode.data.nodeDef,
            uploadedFileName: rfNode.data.uploadedFileName,
            onNodeFileSelect: rfNode.data.onNodeFileSelect,
            onRequestDelete: rfNode.data.onRequestDelete,
          },
        };
      }),
    );
  }, [rfNodes, setNodes]);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, inputValues: nodeInputs[n.id] || {} },
      })),
    );
  }, [nodeInputs, setNodes]);

  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: {
          ...n.data,
          uploadedFileName: nodeFiles[n.id]?.name ?? null,
        },
      })),
    );
  }, [nodeFiles, setNodes]);

  useEffect(() => {
    const connected: Record<string, Record<string, boolean>> = {};
    for (const edge of edges) {
      if (!connected[edge.target]) connected[edge.target] = {};
      connected[edge.target][edge.targetHandle || "default"] = true;
    }
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, connectedInputs: connected[n.id] || {} },
      })),
    );
  }, [edges, setNodes]);

  const getPortType = useCallback(
    (nodeId: string, portKey: string, kind: "input" | "output") => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) {
        return undefined;
      }
      const def = nodeDefMap.get(node.data.nodeDefinitionId as string);
      if (
        def?.fnKey === "run.workflow" ||
        def?.fnKey === "get.inputs" ||
        def?.fnKey === "send.outputs"
      ) {
        if (/^input\d+$/.test(portKey) || /^output\d+$/.test(portKey)) {
          return "any";
        }
      }
      if (
        kind === "output" &&
        def?.fnKey === "switch" &&
        (portKey === "default" || /^case\d+$/.test(portKey))
      ) {
        return "any";
      }
      const ports = kind === "input" ? def?.inputs : def?.outputs;
      return ports?.find((p) => p.key === portKey)?.type;
    },
    [nodes, nodeDefMap],
  );

  const onConnect = useCallback(
    (params: Connection) => {
      const sourceType = getPortType(
        params.source ?? "",
        params.sourceHandle ?? "default",
        "output",
      );
      const targetType = getPortType(
        params.target ?? "",
        params.targetHandle ?? "default",
        "input",
      );
      if (!isTypeCompatible(sourceType, targetType)) {
        toast.error(
          t("workflows.editor.incompatibleTypes", {
            source: sourceType ?? "?",
            target: targetType ?? "?",
          }),
        );
        return;
      }
      setEdges((eds) => {
        const filtered = eds.filter(
          (e) =>
            !(
              e.target === params.target &&
              e.targetHandle === params.targetHandle
            ),
        );
        return addEdge(
          {
            ...params,
            markerEnd: { type: MarkerType.ArrowClosed },
            animated: true,
          },
          filtered,
        );
      });
      dispatch(markWorkflowDirty());
    },
    [setEdges, getPortType, t, dispatch, toast],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const allocateNodeId = useCallback((): number => {
    let maxId = lastAllocatedIdRef.current;
    for (const node of nodes) {
      maxId = Math.max(maxId, parseInt(node.id) || 0);
    }
    for (const node of initialNodes) {
      maxId = Math.max(maxId, node.id || 0);
    }
    const newId = maxId + 1;
    lastAllocatedIdRef.current = newId;
    return newId;
  }, [nodes, initialNodes]);

  const createNode = useCallback(
    (
      source: NodeCreationSource,
      position: FlowPosition,
      newId: number,
    ): void => {
      const { def, defId, fallbackName, fallbackFnKey } = source;
      const defaultInputs: Record<string, unknown> = {};
      if (def) {
        for (const input of def.inputs) {
          if (input.defaultValue !== undefined) {
            defaultInputs[input.key] = input.defaultValue;
          }
        }
      }
      const name =
        localized(def?.title) ||
        def?.name ||
        fallbackName ||
        t("workflows.execution.nodeFallback", { id: newId });
      const nodeKey = String(newId);

      setNodeInputs((prev) => ({ ...prev, [nodeKey]: defaultInputs }));
      setNodes((nds) => [
        ...nds,
        {
          id: nodeKey,
          type: "workflow",
          position: { x: position.x, y: position.y },
          data: {
            label: name,
            fnKey: def?.fnKey ?? fallbackFnKey ?? "",
            nodeDefinitionId: def?._id ?? defId,
            nodeId: newId,
            nodeDef: def,
            inputValues: defaultInputs,
            connectedInputs: {},
            modelOptions,
            assistantOptions,
            uploadedFileName: null,
            onNodeFileSelect: (file: File | null) => {
              setNodeFiles((prev) => ({
                ...prev,
                [nodeKey]: file ?? null,
              }));
            },
            onInputChange: (key: string, value: unknown) =>
              handleNodeInputChange(nodeKey, key, value),
            onRequestDelete: requestDeleteNode,
          },
        },
      ]);
      dispatch(markWorkflowDirty());
      setAnnouncement(t("workflows.editor.nodeAdded", { name, id: newId }));
    },
    [
      localized,
      t,
      setNodeInputs,
      setNodes,
      handleNodeInputChange,
      requestDeleteNode,
      dispatch,
      modelOptions,
      assistantOptions,
    ],
  );

  const addNodeAtCenter = useCallback(
    (clickedDef: NodeDef): void => {
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      const def = nodeDefMap.get(clickedDef._id) ?? clickedDef;
      const center = reactFlowInstance.screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      const step =
        (clickAddCountRef.current % CLICK_ADD_CASCADE_WRAP) *
        CLICK_ADD_CASCADE_STEP;
      clickAddCountRef.current += 1;
      const position: FlowPosition = {
        x: center.x - NODE_CENTER_OFFSET_X + step,
        y: center.y - NODE_CENTER_OFFSET_Y + step,
      };
      const newId = allocateNodeId();
      createNode(
        {
          def,
          defId: def._id,
          fallbackName: localized(def.title) || def.name,
          fallbackFnKey: def.fnKey,
        },
        position,
        newId,
      );
    },
    [reactFlowInstance, nodeDefMap, allocateNodeId, createNode, localized],
  );

  const handlePaletteAdd = useCallback(
    (paletteNode: PaletteNode): void => {
      const def = nodeDefMap.get(paletteNode._id);
      if (!def) {
        return;
      }
      addNodeAtCenter(def);
      setPaletteOpen(false);
    },
    [nodeDefMap, addNodeAtCenter],
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      let defId: string | null = null;
      try {
        const json = event.dataTransfer.getData("application/json");
        if (json) defId = (JSON.parse(json) as { defId: string }).defId;
      } catch {
        defId = null;
      }
      if (!defId) defId = event.dataTransfer.getData("text/plain") || null;
      const dragData = dragDataRef.current;
      if (!defId) defId = dragData?.defId ?? null;
      if (!defId) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const def =
        nodeDefMap.get(defId) ||
        (dragData ? nodeDefMap.get(dragData.defId) : undefined);
      const newId = allocateNodeId();
      createNode(
        {
          def,
          defId,
          fallbackName: dragData?.defName,
          fallbackFnKey: dragData?.fnKey,
        },
        position,
        newId,
      );
      dragDataRef.current = null;
    },
    [reactFlowInstance, nodeDefMap, allocateNodeId, createNode],
  );

  const fileUploadDefIds = useMemo(() => {
    const ids = new Set<string>();
    for (const def of nodeDefs) {
      if (def.fnKey === "file.upload") {
        ids.add(def._id);
      }
    }
    return ids;
  }, [nodeDefs]);

  const hasFileUpload = useMemo(
    () =>
      nodes.some(
        (n) =>
          fileUploadDefIds.has(n.data.nodeDefinitionId as string) ||
          n.data.fnKey === "file.upload",
      ),
    [nodes, fileUploadDefIds],
  );

  const buildSavedState = useCallback(
    (inputOverrides: Record<string, Record<string, unknown>> = {}) => {
      const savedNodes: WorkflowNode[] = nodes.map((n) => {
        const def = n.data.nodeDef as NodeDef | undefined;
        const fileInputKeys = new Set(
          (def?.inputs ?? [])
            .filter((input) => input.type === "file")
            .map((input) => input.key),
        );
        const inputs = {
          ...(inputOverrides[n.id] ?? nodeInputs[n.id] ?? {}),
        };
        for (const key of fileInputKeys) {
          delete inputs[key];
        }
        return {
          id: parseInt(n.id),
          nodeDefinitionId: (n.data.nodeDefinitionId as string) || "",
          name: (n.data.label as string) || "",
          disabled: false,
          x: n.position.x,
          y: n.position.y,
          w: 200,
          h: 80,
          inputs,
        };
      });

      const savedEdges: WorkflowEdge[] = edges.map((e) => ({
        sourceNodeId: parseInt(e.source),
        sourceKey: e.sourceHandle || "default",
        targetNodeId: parseInt(e.target),
        targetKey: e.targetHandle || "default",
      }));

      return { savedNodes, savedEdges };
    },
    [nodes, edges, nodeInputs],
  );

  const handleSave = () => {
    const { savedNodes, savedEdges } = buildSavedState();
    onSave(savedNodes, savedEdges);
  };

  const saveCurrent = useCallback(() => {
    const { savedNodes, savedEdges } = buildSavedState();
    onSave(savedNodes, savedEdges);
  }, [buildSavedState, onSave]);

  useEffect(() => {
    onRegisterSave?.(saveCurrent);
  }, [onRegisterSave, saveCurrent]);

  const handleNodeDoubleClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      const def = (node.data?.nodeDef as NodeDef | undefined) ?? null;
      if (def?.fnKey !== "run.workflow") {
        return;
      }
      const nodeId = node.id;
      const openChild = async () => {
        const existingId = String(nodeInputs[nodeId]?.workflowId ?? "").trim();
        if (existingId) {
          const { savedNodes, savedEdges } = buildSavedState();
          onSave(savedNodes, savedEdges);
          router.push(`/workflows/${existingId}`);
          return;
        }
        try {
          const { data } = await workflowCrudApi.create(
            t("workflows.editor.childWorkflowName"),
            parentWorkflowId || workflowId,
          );
          const childId = data.workflow._id;
          const updatedInputs = {
            ...(nodeInputs[nodeId] || {}),
            workflowId: childId,
          };
          setNodeInputs((prev) => ({
            ...prev,
            [nodeId]: updatedInputs,
          }));
          const { savedNodes, savedEdges } = buildSavedState({
            [nodeId]: updatedInputs,
          });
          onSave(savedNodes, savedEdges);
          router.push(`/workflows/${childId}`);
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : t("workflows.editor.childWorkflowError"),
          );
        }
      };
      openChild();
    },
    [
      nodeInputs,
      parentWorkflowId,
      workflowId,
      setNodeInputs,
      router,
      buildSavedState,
      onSave,
      t,
      toast,
    ],
  );

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {!isMobile && (
        <div className="hidden w-60 shrink-0 flex-col border-r border-hairline-strong bg-canvas-soft md:flex">
          <NodePalette
            search={nodeSearch}
            onSearchChange={setNodeSearch}
            categories={categories}
            categoryLabel={categoryLabel}
            filteredByCategory={filteredByCategory}
            closedCategories={closedCategories}
            onToggleCategory={toggleCategory}
            onAddNode={handlePaletteAdd}
            onDragStartNode={handlePaletteDragStart}
            onDragEndNode={handlePaletteDragEnd}
          />
        </div>
      )}
      {isMobile && paletteOpen && (
        <EditorDrawer
          side="left"
          desktop="hidden"
          labelledBy="node-palette-title"
          onClose={closePalette}
          panelClassName="w-60 max-w-[85%] bg-canvas-soft"
        >
          <NodePalette
            titleId="node-palette-title"
            search={nodeSearch}
            onSearchChange={setNodeSearch}
            categories={categories}
            categoryLabel={categoryLabel}
            filteredByCategory={filteredByCategory}
            closedCategories={closedCategories}
            onToggleCategory={toggleCategory}
            onAddNode={handlePaletteAdd}
            onDragStartNode={handlePaletteDragStart}
            onDragEndNode={handlePaletteDragEnd}
            onClose={closePalette}
            closeLabel={t("workflows.editor.closePalette")}
          />
        </EditorDrawer>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-hairline-strong bg-surface-card px-4 py-2 md:flex-nowrap">
          <button
            type="button"
            onClick={openPalette}
            aria-haspopup="dialog"
            aria-expanded={paletteOpen}
            className="btn-secondary md:hidden"
          >
            {t("workflows.editor.nodes")}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-secondary disabled:opacity-50"
          >
            {saving ? t("workflows.editor.saving") : t("workflows.editor.save")}
          </button>
          <button
            onClick={() => {
              if (running) {
                handleCancelExecution();
                return;
              }
              setCancelError(null);
              const { savedNodes, savedEdges } = buildSavedState();
              if (hasFileUpload) {
                const uploadNode = nodes.find(
                  (n) =>
                    fileUploadDefIds.has(n.data.nodeDefinitionId as string) ||
                    n.data.fnKey === "file.upload",
                );
                const file = uploadNode ? nodeFiles[uploadNode.id] : undefined;
                if (!file) {
                  toast.info(t("workflows.editor.fileUploadRequired"));
                  return;
                }
                onRun(file, savedNodes, savedEdges);
              } else {
                onRun(undefined, savedNodes, savedEdges);
              }
              handleOpenExecution();
            }}
            disabled={cancelling}
            className="btn-primary"
          >
            {running
              ? cancelling
                ? t("workflows.editor.stopping")
                : t("workflows.editor.stop")
              : t("workflows.editor.run")}
          </button>
          {running && cancelError !== null && (
            <span
              role="alert"
              className="text-xs font-medium text-semantic-error"
            >
              {cancelError
                ? `${t("workflows.editor.cancelFailed")} ${cancelError}`
                : t("workflows.editor.cancelFailed")}
            </span>
          )}
          {running && (
            <button
              onClick={handleToggleExecution}
              aria-expanded={execSidebarOpen}
              className={`rounded-md border px-3 py-1.5 text-sm transition cursor-pointer ${
                execSidebarOpen
                  ? "border-primary/50 bg-primary/10 text-primary-active"
                  : "border-hairline-strong bg-surface-card text-body hover:bg-surface-strong"
              }`}
            >
              {t("workflows.editor.execution")}
            </button>
          )}
          <button
            onClick={handleToggleChat}
            aria-expanded={chatOpen}
            className={`rounded-md border px-3 py-1.5 text-sm transition cursor-pointer ${
              chatOpen
                ? "border-primary/50 bg-primary/10 text-primary-active"
                : "border-hairline-strong bg-surface-card text-body hover:bg-surface-strong"
            }`}
          >
            {t("workflows.editor.assistant")}
          </button>
          <div className="ml-auto flex min-w-0 flex-wrap items-center gap-3">
            <SaveStatusBar
              status={saveStatus}
              error={saveError}
              dirty={dirty}
              saving={saving}
              onRetry={handleSave}
            />
            <span className="hidden text-xs text-muted md:inline">
              {t("workflows.editor.hint")}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div
            key={workflowId}
            ref={reactFlowWrapper}
            className="flex-1"
            onDrop={onDrop}
            onDragOver={onDragOver}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={handleNodesChange}
              onEdgesChange={handleEdgesChange}
              onConnect={onConnect}
              onNodeDoubleClick={handleNodeDoubleClick}
              nodeTypes={nodeTypes}
              fitView
              deleteKeyCode={null}
              className="bg-canvas-soft"
            >
              <Background />
              <div id="rf-controls">
                <Controls />
              </div>
              <div id="rf-minimap">
                <MiniMap
                  nodeColor={isDark ? "#8a94a8" : undefined}
                  maskColor={isDark ? "rgba(138,180,255,0.15)" : undefined}
                />
              </div>
            </ReactFlow>
          </div>
          <ExecutionSidebar
            open={execSidebarOpen}
            onClose={closeExecution}
            nodes={initialNodes}
          />
          <WorkflowChat
            workflowId={workflowId}
            open={chatOpen}
            onClose={closeChat}
            onWorkflowUpdated={onWorkflowUpdated}
          />
        </div>
      </div>
      <span
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </span>
    </div>
  );
}

export default function WorkflowEditor(props: WorkflowEditorProps) {
  return (
    <ReactFlowProvider>
      <EditorInner {...props} />
    </ReactFlowProvider>
  );
}
