import { NonRetriableError } from "inngest";
import { inngest } from "./client";
import { workflowChannel } from "./channels";
import { decideYesNo } from "@/lib/llm/decide";
import {
  isWorkflowRunId,
  prepareExecution,
  traverseWorkflow,
} from "@/lib/workflow/execution";

export const setupCheck = inngest.createFunction(
  {
    id: "setup-check",
    triggers: { event: "workflow/setup.check" },
    retries: 0,
  },
  async ({ event, step }) =>
    step.run("verify-setup", async () => ({
      message: "Inngest is working.",
      received: event.data.message,
    }))
);

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    triggers: { event: "workflow/run.requested" },
    retries: 0,
    concurrency: 1,
    idempotency: "event.data.workflowRunId",

    onFailure: async ({ event, error, step }) => {
      const workflowRunId =
        event.data.event?.data?.workflowRunId;

      if (!isWorkflowRunId(workflowRunId)) return;

      const channel = workflowChannel({ workflowRunId });

      await step.realtime.publish(
        "run-failed",
        channel.failure,
        {
          message: error.message || "The workflow failed.",
        }
      );
    },
  },

  async ({ event, step }) => {
    let payload;

    try {
      if (!isWorkflowRunId(event.data?.workflowRunId)) {
        throw new Error("A valid workflowRunId is required.");
      }

      payload = prepareExecution(event.data);
    } catch (error) {
      throw new NonRetriableError(error.message);
    }

    const channel = workflowChannel({
      workflowRunId: event.data.workflowRunId,
    });

    const trace = await traverseWorkflow({
      ...payload,
      step,
      decide: decideYesNo,

      publish: (id, update) =>
        step.realtime.publish(id, channel.progress, update),
    });

    await step.realtime.publish(
      "run-completed",
      channel.progress,
      {
        status: "completed",
        activeNodeId: null,
        trace,
      }
    );

    return {
      workflowRunId: event.data.workflowRunId,
      executionOrder: trace.map((record) => record.nodeId),
      trace,
    };
  }
);