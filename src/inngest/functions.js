import { inngest } from "./client";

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