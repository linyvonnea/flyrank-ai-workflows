"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function RunPanel({ getWorkflow, ready }) {
  const [input, setInput] = useState(
    "I was charged twice for my subscription. Please help me get a refund."
  );

  const [busy, setBusy] = useState(false);
  const [submission, setSubmission] = useState(null);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  async function runWorkflow() {
    if (!ready || busy) return;

    const controller = new AbortController();
    controllerRef.current = controller;

    setBusy(true);
    setError("");
    setSubmission(null);

    try {
      const workflow = getWorkflow();

      const response = await fetch(
        "/api/workflows/runs",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ workflow, input }),
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(15_000),
          ]),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Submission failed."
        );
      }

      if (!controller.signal.aborted) {
        setSubmission(data);
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(
          ["TimeoutError", "AbortError"].includes(error.name)
            ? "Submission timed out. Check Inngest before starting another run."
            : error.message
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false);
      }

      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }

  return (
    <section className="space-y-3 rounded-xl border p-4">
      <label
        className="block font-medium"
        htmlFor="workflow-input"
      >
        Message to evaluate
      </label>

      <Textarea
        id="workflow-input"
        value={input}
        maxLength={4000}
        disabled={busy}
        style={{ height: 90, fieldSizing: "fixed" }}
        placeholder="Enter the message that every visited node should evaluate."
        onChange={(event) => setInput(event.target.value)}
      />

      <Button
        type="button"
        onClick={runWorkflow}
        disabled={!ready || busy || !input.trim()}
      >
        {busy ? "Queuing..." : "Run workflow"}
      </Button>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {submission && (
        <div
          className="space-y-1 text-sm"
          aria-live="polite"
        >
          <p>{submission.message}</p>

          <p className="break-all text-muted-foreground">
            Run reference: {submission.workflowRunId}
          </p>

          <a
            className="underline"
            href="http://localhost:8288"
            target="_blank"
            rel="noreferrer"
          >
            Open Inngest dashboard
          </a>
        </div>
      )}
    </section>
  );
}