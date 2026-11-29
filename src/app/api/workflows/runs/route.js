import { randomUUID } from "node:crypto";
import { inngest } from "@/inngest/client";
import { getLlmClient } from "@/lib/llm/client";
import { prepareExecution } from "@/lib/workflow/execution";

export const runtime = "nodejs";

export async function POST(request) {
  let payload;

  try {
    payload = prepareExecution(await request.json());
  } catch (error) {
    return Response.json(
      {
        error: error instanceof SyntaxError
          ? "Request body must be valid JSON."
          : error.message,
      },
      { status: 400 }
    );
  }

  try {
    getLlmClient();
  } catch {
    return Response.json(
      {
        error: "Configure LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL in .env.local.",
      },
      { status: 503 }
    );
  }

  const workflowRunId = randomUUID();

  try {
    const result = await inngest.send({
      id: workflowRunId,
      name: "workflow/run.requested",
      data: {
        workflowRunId,
        ...payload,
      },
    });

    return Response.json(
      {
        workflowRunId,
        eventIds: result.ids,
        message: "Workflow queued. Inspect execute-workflow in the Inngest dashboard.",
      },
      { status: 202 }
    );
  } catch (error) {
    console.error(
      "Workflow enqueue failed:",
      error.name
    );

    return Response.json(
      {
        error: "Could not queue the workflow. Check that the Inngest dev server is running.",
      },
      { status: 503 }
    );
  }
}