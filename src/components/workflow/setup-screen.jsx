"use client";

import { useState } from "react";
import { ReactFlow, Background, Controls } from "@xyflow/react";
import { Button } from "@/components/ui/button";

const initialNodes = [
  {
    id: "decision-1",
    position: { x: 100, y: 100 },
    data: { label: "Is this a support request?" },
    style: {
      width: 240,
      background: "#ffffff",
      color: "#0f172a",
    },
  },
];

export default function SetupScreen() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function testInngest() {
    setBusy(true);
    setMessage("Sending setup event...");

    try {
      const response = await fetch("/api/setup-check", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Setup check failed.");
      }

      setMessage(data.message);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">
          AI Workflow Builder
        </h1>

        <p className="text-muted-foreground">
          Build visual workflows with YES and NO decisions.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border p-5">
        <Button
          type="button"
          onClick={testInngest}
          disabled={busy}
        >
          {busy ? "Sending..." : "Test Inngest"}
        </Button>

        <p
          className="text-sm text-muted-foreground"
          aria-live="polite"
        >
          {message || "Send a test event to verify background execution."}
        </p>
      </section>

      <div
        className="overflow-hidden rounded-xl border"
        style={{ width: "100%", height: 420 }}
      >
        <ReactFlow
          defaultNodes={initialNodes}
          defaultEdges={[]}
          nodesConnectable={false}
          colorMode="light"
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </main>
  );
}