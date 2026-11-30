import { realtime } from "inngest";
import { z } from "zod";

const traceRecord = z.object({
  order: z.number().int().positive(),
  nodeId: z.string(),
  title: z.string(),
  question: z.string(),
  answer: z.enum(["YES", "NO"]),
});

export const workflowChannel = realtime.channel({
  name: ({ workflowRunId }) => "workflow:" + workflowRunId,

  topics: {
    progress: {
      schema: z.object({
        status: z.enum(["running", "completed"]),
        activeNodeId: z.string().nullable(),
        trace: z.array(traceRecord).max(20),
      }),
    },

    failure: {
      schema: z.object({
        message: z.string(),
      }),
    },
  },
});