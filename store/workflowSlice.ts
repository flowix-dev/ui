import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { WorkflowNode, WorkflowEdge } from "@/lib/types";
import { workflowCrudApi } from "@/lib/api";

interface Workflow {
  _id: string;
  name: string;
  authorId: string;
  parentWorkflowId?: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: string;
  updatedAt: string;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

interface WorkflowState {
  workflows: Workflow[];
  currentWorkflow: Workflow | null;
  activeWorkflowId: string | null;
  loading: boolean;
  creating: boolean;
  createError: string | null;
  saving: boolean;
  error: string | null;
  errorStatus: number | null;
  loadError: string | null;
  loadErrorStatus: number | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  dirty: boolean;
  editCount: number;
  pendingEditCount: number;
}

interface FetchWorkflowRejected {
  message: string;
  status: number | null;
}

const initialState: WorkflowState = {
  workflows: [],
  currentWorkflow: null,
  activeWorkflowId: null,
  loading: false,
  creating: false,
  createError: null,
  saving: false,
  error: null,
  errorStatus: null,
  loadError: null,
  loadErrorStatus: null,
  saveStatus: "idle",
  saveError: null,
  dirty: false,
  editCount: 0,
  pendingEditCount: 0,
};

function getApiErrorMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) {
    return null;
  }
  const data: unknown = error.response?.data;
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string" &&
    data.message.length > 0
  ) {
    return data.message;
  }
  return error.message || null;
}

export const fetchWorkflows = createAsyncThunk(
  "workflow/fetchAll",
  async () => {
    const { data } = await workflowCrudApi.list();
    return data.workflows;
  },
);

export const fetchWorkflow = createAsyncThunk<
  Workflow,
  string,
  { rejectValue: FetchWorkflowRejected }
>("workflow/fetch", async (id, { rejectWithValue }) => {
  try {
    const { data } = await workflowCrudApi.get(id);
    return data.workflow as Workflow;
  } catch (error) {
    if (!axios.isAxiosError(error)) {
      return rejectWithValue({
        message: "Failed to load workflow",
        status: null,
      });
    }
    return rejectWithValue({
      message: getApiErrorMessage(error) ?? "Failed to load workflow",
      status: error.response?.status ?? null,
    });
  }
});

export const createWorkflow = createAsyncThunk(
  "workflow/create",
  async (payload: { name: string; parentWorkflowId?: string }) => {
    const { data } = await workflowCrudApi.create(
      payload.name,
      payload.parentWorkflowId,
    );
    return data.workflow;
  },
);

export const saveWorkflow = createAsyncThunk(
  "workflow/save",
  async ({
    id,
    name,
    nodes,
    edges,
  }: {
    id: string;
    name?: string;
    nodes?: WorkflowNode[];
    edges?: WorkflowEdge[];
  }) => {
    const { data } = await workflowCrudApi.update(id, { name, nodes, edges });
    return data.workflow;
  },
);

export const deleteWorkflow = createAsyncThunk(
  "workflow/delete",
  async (id: string) => {
    await workflowCrudApi.delete(id);
    return id;
  },
);

const workflowSlice = createSlice({
  name: "workflow",
  initialState,
  reducers: {
    clearCurrentWorkflow(state) {
      state.currentWorkflow = null;
      state.activeWorkflowId = null;
      state.loading = false;
      state.saving = false;
      state.error = null;
      state.errorStatus = null;
      state.loadError = null;
      state.loadErrorStatus = null;
      state.saveStatus = "idle";
      state.saveError = null;
      state.dirty = false;
    },
    updateWorkflowNodes(state, action) {
      if (state.currentWorkflow) {
        state.currentWorkflow.nodes = action.payload;
      }
    },
    updateWorkflowEdges(state, action) {
      if (state.currentWorkflow) {
        state.currentWorkflow.edges = action.payload;
      }
    },
    markWorkflowDirty(state) {
      state.dirty = true;
      state.editCount += 1;
      if (state.saveStatus === "saved" || state.saveStatus === "error") {
        state.saveStatus = "idle";
        state.saveError = null;
      }
    },
    resetWorkflowDirty(state) {
      state.dirty = false;
    },
    clearCreateError(state) {
      state.createError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkflows.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(fetchWorkflows.fulfilled, (s, a) => {
        s.loading = false;
        s.workflows = a.payload;
      })
      .addCase(fetchWorkflows.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message || "Failed to load workflows";
      })
      .addCase(fetchWorkflow.pending, (s, a) => {
        s.activeWorkflowId = a.meta.arg;
        s.loading = true;
        s.saving = false;
        s.error = null;
        s.errorStatus = null;
        s.loadError = null;
        s.loadErrorStatus = null;
        s.saveStatus = "idle";
        s.saveError = null;
        s.dirty = false;
      })
      .addCase(fetchWorkflow.fulfilled, (s, a) => {
        if (a.meta.arg !== s.activeWorkflowId) {
          return;
        }
        s.loading = false;
        s.loadError = null;
        s.loadErrorStatus = null;
        s.currentWorkflow = a.payload;
        s.saveStatus = "idle";
        s.saveError = null;
        s.dirty = false;
      })
      .addCase(fetchWorkflow.rejected, (s, a) => {
        if (a.meta.arg !== s.activeWorkflowId) {
          return;
        }
        const message =
          a.payload?.message ?? a.error.message ?? "Failed to load workflow";
        const status = a.payload?.status ?? null;
        s.loading = false;
        s.error = message;
        s.errorStatus = status;
        s.loadError = message;
        s.loadErrorStatus = status;
      })
      .addCase(createWorkflow.pending, (s) => {
        s.creating = true;
        s.createError = null;
      })
      .addCase(createWorkflow.fulfilled, (s, a) => {
        s.creating = false;
        s.createError = null;
        s.workflows.unshift(a.payload);
        s.currentWorkflow = a.payload;
      })
      .addCase(createWorkflow.rejected, (s, a) => {
        s.creating = false;
        s.createError = a.error.message || "Failed to create workflow";
      })
      .addCase(saveWorkflow.pending, (s) => {
        s.saving = true;
        s.saveStatus = "saving";
        s.saveError = null;
        s.pendingEditCount = s.editCount;
      })
      .addCase(saveWorkflow.fulfilled, (s, a) => {
        if (a.meta.arg.id !== s.activeWorkflowId) {
          return;
        }
        s.saving = false;
        s.saveStatus = "saved";
        s.saveError = null;
        s.currentWorkflow = a.payload;
        const idx = s.workflows.findIndex((w) => w._id === a.payload._id);
        if (idx >= 0) s.workflows[idx] = a.payload;
        if (s.editCount === s.pendingEditCount) s.dirty = false;
      })
      .addCase(saveWorkflow.rejected, (s, a) => {
        if (a.meta.arg.id !== s.activeWorkflowId) {
          return;
        }
        const message = a.error.message || "Failed to save";
        s.saving = false;
        s.saveStatus = "error";
        s.saveError = message;
        s.error = message;
      })
      .addCase(deleteWorkflow.fulfilled, (s, a) => {
        s.workflows = s.workflows.filter((w) => w._id !== a.payload);
        if (s.currentWorkflow?._id === a.payload) s.currentWorkflow = null;
        if (s.activeWorkflowId === a.payload) s.activeWorkflowId = null;
      });
  },
});

export const {
  clearCurrentWorkflow,
  updateWorkflowNodes,
  updateWorkflowEdges,
  markWorkflowDirty,
  resetWorkflowDirty,
  clearCreateError,
} = workflowSlice.actions;
export default workflowSlice.reducer;
