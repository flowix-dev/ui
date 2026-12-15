import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { WorkflowExecution, NodeExecutionStatus } from "@/lib/types";
import { workflowApi } from "@/lib/api";
import { getApiErrorStatus, getApiServerMessage } from "@/lib/apiError";

export interface FetchExecutionRejected {
  message: string;
  status: number | null;
}

interface ExecutionState {
  currentExecution: WorkflowExecution | null;
  nodeStatuses: Record<number, NodeExecutionStatus>;
  running: boolean;
  executions: WorkflowExecution[];
  total: number;
  page: number;
  loading: boolean;
  error: string | null;
  errorStatus: number | null;
  failed: boolean;
}

const initialState: ExecutionState = {
  currentExecution: null,
  nodeStatuses: {},
  running: false,
  executions: [],
  total: 0,
  page: 1,
  loading: false,
  error: null,
  errorStatus: null,
  failed: false,
};

export const runWorkflow = createAsyncThunk(
  "execution/run",
  async (
    { workflowId, file }: { workflowId: string; file?: File },
    { dispatch },
  ) => {
    const { data } = await workflowApi.run(workflowId, file);
    const execId = data.execution._id;
    dispatch(fetchExecution(execId));
    return data.execution;
  },
);

export const fetchExecution = createAsyncThunk<
  WorkflowExecution,
  string,
  { rejectValue: FetchExecutionRejected }
>("execution/fetch", async (executionId, { rejectWithValue }) => {
  try {
    const { data } = await workflowApi.getExecution(executionId);
    return data.execution as WorkflowExecution;
  } catch (error) {
    return rejectWithValue({
      message: getApiServerMessage(error) ?? "",
      status: getApiErrorStatus(error),
    });
  }
});

export const fetchWorkflowExecutions = createAsyncThunk(
  "execution/fetchWorkflowExecutions",
  async ({
    workflowId,
    page,
    limit,
  }: {
    workflowId: string;
    page: number;
    limit: number;
  }) => {
    const { data } = await workflowApi.getWorkflowExecutions(
      workflowId,
      page,
      limit,
    );
    return data;
  },
);

export const fetchUserExecutions = createAsyncThunk(
  "execution/fetchUserExecutions",
  async ({ page, limit }: { page: number; limit: number }) => {
    const { data } = await workflowApi.getUserExecutions(page, limit);
    return data;
  },
);

const executionSlice = createSlice({
  name: "execution",
  initialState,
  reducers: {
    clearCurrentExecution(state) {
      state.currentExecution = null;
      state.nodeStatuses = {};
      state.running = false;
    },
    clearError(state) {
      state.error = null;
    },
    setNodeStatus(
      state,
      action: { payload: { nodeId: number; status: NodeExecutionStatus } },
    ) {
      state.nodeStatuses[action.payload.nodeId] = action.payload.status;
    },
    setExecutionRunning(state, action: { payload: boolean }) {
      state.running = action.payload;
    },
    updateExecutionStatus(
      state,
      action: { payload: Partial<WorkflowExecution> },
    ) {
      if (state.currentExecution) {
        state.currentExecution = {
          ...state.currentExecution,
          ...action.payload,
        };
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(runWorkflow.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(runWorkflow.fulfilled, (state, action) => {
      state.loading = false;
      state.currentExecution = action.payload;
      state.nodeStatuses = {};
      state.running = true;
    });
    builder.addCase(runWorkflow.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || "Failed to run workflow";
    });

    builder.addCase(fetchExecution.pending, (state) => {
      state.loading = true;
      state.error = null;
      state.errorStatus = null;
      state.failed = false;
      state.currentExecution = null;
      state.nodeStatuses = {};
      state.running = false;
    });
    builder.addCase(fetchExecution.fulfilled, (state, action) => {
      state.loading = false;
      state.error = null;
      state.errorStatus = null;
      state.failed = false;
      state.currentExecution = action.payload;
      for (const ne of action.payload.nodeExecutions || []) {
        state.nodeStatuses[ne.nodeId] = ne.status;
      }
      state.running =
        action.payload.status === "running" ||
        action.payload.status === "pending";
    });
    builder.addCase(fetchExecution.rejected, (state, action) => {
      const message = action.payload?.message ?? "";
      state.loading = false;
      state.failed = true;
      state.error = message.length > 0 ? message : null;
      state.errorStatus = action.payload?.status ?? null;
      state.currentExecution = null;
      state.nodeStatuses = {};
      state.running = false;
    });

    builder.addCase(fetchWorkflowExecutions.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchWorkflowExecutions.fulfilled, (state, action) => {
      state.loading = false;
      state.executions = action.payload.executions;
      state.total = action.payload.total;
      state.page = action.payload.page;
    });
    builder.addCase(fetchWorkflowExecutions.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || "Failed to fetch executions";
    });

    builder.addCase(fetchUserExecutions.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchUserExecutions.fulfilled, (state, action) => {
      state.loading = false;
      state.executions = action.payload.executions;
      state.total = action.payload.total;
      state.page = action.payload.page;
    });
    builder.addCase(fetchUserExecutions.rejected, (state, action) => {
      state.loading = false;
      state.error = action.error.message || "Failed to fetch executions";
    });
  },
});

export const {
  clearCurrentExecution,
  clearError,
  setNodeStatus,
  setExecutionRunning,
  updateExecutionStatus,
} = executionSlice.actions;
export default executionSlice.reducer;
