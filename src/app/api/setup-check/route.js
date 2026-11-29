import { inngest } from "@/inngest/client";

export const runtime = "nodejs";

export async function POST() {
  try {
    const result = await inngest.send({
      name: "workflow/setup.check",
      data: { message: "Hello from the workflow builder." },
    });

    return Response.json(
      {
        message: "Event queued. Check Inngest Runs for completion.",
        eventIds: result.ids,
      },
      { status: 202 }
    );
  } catch (error) {
    console.error("Setup event failed:", error.message);

    return Response.json(
      {
        error: "Could not send the event. Check that the Inngest dev server is running.",
      },
      { status: 503 }
    );
  }
}