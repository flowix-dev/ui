import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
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
  loading: boolean;
  saving: boolean;
  error: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  dirty: boolean;
  editCount: number;
  pendingEditCount: number;
}

const initialState: WorkflowState = {
  workflows: [],
  currentWorkflow: null,
  loading: false,
  saving: false,
  error: null,
  saveStatus: "idle",
  saveError: null,
  dirty: false,
  editCount: 0,
  pendingEditCount: 0,
};

export const fetchWorkflows = createAsyncThunk(
  "workflow/fetchAll",
  async () => {
    const { data } = await workflowCrudApi.list();
    return data.workflows;
  },
);

export const fetchWorkflow = createAsyncThunk(
  "workflow/fetch",
  async (id: string) => {
    const { data } = await workflowCrudApi.get(id);
    return data.workflow;
  },
);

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
      .addCase(fetchWorkflow.pending, (s) => {
        s.loading = true;
        s.error = null;
        s.saveStatus = "idle";
        s.saveError = null;
        s.dirty = false;
      })
      .addCase(fetchWorkflow.fulfilled, (s, a) => {
        s.loading = false;
        s.currentWorkflow = a.payload;
        s.saveStatus = "idle";
        s.saveError = null;
        s.dirty = false;
      })
      .addCase(fetchWorkflow.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message || "Failed to load workflow";
      })
      .addCase(createWorkflow.pending, (s) => {
        s.loading = true;
      })
      .addCase(createWorkflow.fulfilled, (s, a) => {
        s.loading = false;
        s.workflows.unshift(a.payload);
        s.currentWorkflow = a.payload;
      })
      .addCase(createWorkflow.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message || "Failed to create workflow";
      })
      .addCase(saveWorkflow.pending, (s) => {
        s.saving = true;
        s.saveStatus = "saving";
        s.saveError = null;
        s.pendingEditCount = s.editCount;
      })
      .addCase(saveWorkflow.fulfilled, (s, a) => {
        s.saving = false;
        s.saveStatus = "saved";
        s.saveError = null;
        s.currentWorkflow = a.payload;
        const idx = s.workflows.findIndex((w) => w._id === a.payload._id);
        if (idx >= 0) s.workflows[idx] = a.payload;
        if (s.editCount === s.pendingEditCount) s.dirty = false;
      })
      .addCase(saveWorkflow.rejected, (s, a) => {
        const message = a.error.message || "Failed to save";
        s.saving = false;
        s.saveStatus = "error";
        s.saveError = message;
        s.error = message;
      })
      .addCase(deleteWorkflow.fulfilled, (s, a) => {
        s.workflows = s.workflows.filter((w) => w._id !== a.payload);
        if (s.currentWorkflow?._id === a.payload) s.currentWorkflow = null;
      });
  },
});

export const {
  clearCurrentWorkflow,
  updateWorkflowNodes,
  updateWorkflowEdges,
  markWorkflowDirty,
  resetWorkflowDirty,
} = workflowSlice.actions;
export default workflowSlice.reducer;
