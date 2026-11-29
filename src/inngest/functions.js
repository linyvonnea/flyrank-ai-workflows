import { NonRetriableError } from "inngest";
import { inngest } from "./client";
import { decideYesNo } from "@/lib/llm/decide";
import {
  prepareExecution,
  traverseWorkflow,
} from "@/lib/workflow/execution";

export const setupCheck = inngest.createFunction(
  {
    id: "setup-check",
    triggers: { event: "workflow/setup.check" },
    retries: 0,
  },
  async ({ event, step }) => {
    return await step.run("verify-setup", async () => ({
      message: "Inngest is working.",
      received: event.data.message,
    }));
  }
);

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    triggers: { event: "workflow/run.requested" },
    retries: 0,
    concurrency: 1,
    idempotency: "event.data.workflowRunId",
  },
  async ({ event, step }) => {
    let payload;

    try {
      if (
        typeof event.data?.workflowRunId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
          .test(event.data.workflowRunId)
      ) {
        throw new Error(
          "A valid workflowRunId is required."
        );
      }

      payload = prepareExecution(event.data);
    } catch (error) {
      throw new NonRetriableError(error.message);
    }

    const trace = await traverseWorkflow({
      ...payload,
      step,
      decide: decideYesNo,
    });

    return {
      workflowRunId: event.data.workflowRunId,
      executionOrder: trace.map(
        (record) => record.nodeId
      ),
      trace,
    };
  }
);