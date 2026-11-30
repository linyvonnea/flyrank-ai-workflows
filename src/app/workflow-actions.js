"use server";

import { getClientSubscriptionToken } from "inngest/react";
import { inngest } from "@/inngest/client";
import { workflowChannel } from "@/inngest/channels";
import { isWorkflowRunId } from "@/lib/workflow/execution";

export async function getWorkflowToken(workflowRunId) {
  if (!isWorkflowRunId(workflowRunId)) {
    throw new Error("Invalid workflow run reference.");
  }

  try {
    return await getClientSubscriptionToken(inngest, {
      channel: workflowChannel({ workflowRunId }),
      topics: ["progress", "failure"],
    });
  } catch {
    throw new Error(
      "Could not connect to live updates. Check the Inngest dev server."
    );
  }
}