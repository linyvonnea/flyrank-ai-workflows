"use client";

import { useCallback, useState } from "react";
import { useRealtime } from "inngest/react";
import {
  ReactFlow,
  Background,
  Controls,
} from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getWorkflowToken } from "@/app/workflow-actions";
import { workflowChannel } from "@/inngest/channels";
import { prepareExecution } from "@/lib/workflow/execution";

const TOPICS = ["progress", "failure"];

function ExecutionCanvas({ workflow, progress, failed }) {
  const trace = progress?.trace ?? [];
  const results = new Map(
    trace.map((record) => [record.nodeId, record])
  );

  const activeId = progress?.activeNodeId ?? null;
  const reached = new Set(results.keys());

  if (activeId) reached.add(activeId);

  const nodes = workflow.nodes.map((node) => {
    const record = results.get(node.id);
    const active =
      activeId === node.id &&
      !failed &&
      progress?.status !== "completed";
    const broken = failed && activeId === node.id;

    const status = broken
      ? "Failed"
      : active
        ? "Running..."
        : record
          ? record.answer
          : "Not visited";

    const color = broken
      ? "#dc2626"
      : active
        ? "#2563eb"
        : record
          ? "#16a34a"
          : "#94a3b8";

    return {
      id: node.id,
      type: "default",
      position: node.position,

      data: {
        label: (
          <div className="space-y-2 text-left">
            <div className="font-semibold">
              {node.data.title || node.id}
            </div>

            <div className="text-xs">
              {node.data.prompt}
            </div>

            <div
              className="text-xs font-bold"
              style={{ color }}
            >
              {status}
            </div>
          </div>
        ),
      },

      style: {
        width: 260,
        border: "2px solid " + color,
        borderRadius: 12,
        background: active ? "#eff6ff" : "#ffffff",
        color: "#0f172a",
      },
    };
  });

  const edges = workflow.edges.map((edge) => {
    const sourceResult = results.get(edge.source);

    const followed =
      sourceResult?.answer === edge.answer &&
      reached.has(edge.target);

    const color =
      edge.answer === "YES" ? "#16a34a" : "#dc2626";

    return {
      id: "execution-" + edge.source + "-" + edge.answer,
      source: edge.source,
      target: edge.target,
      type: "smoothstep",
      label: edge.answer,

      animated:
        followed &&
        edge.target === activeId &&
        !failed,

      style: {
        stroke: color,
        strokeWidth: followed ? 4 : 1,
        opacity: followed ? 1 : 0.25,
      },

      markerEnd: {
        type: "arrowclosed",
        color,
      },
    };
  });

  return (
    <div
      className="overflow-hidden rounded-xl border"
      style={{ height: 360 }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesReconnectable={false}
        elementsSelectable={false}
        deleteKeyCode={null}
        colorMode="light"
        fitView
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

function LiveRun({
  workflowRunId,
  input,
  ready,
  getWorkflow,
  onNewRun,
}) {
  const [snapshot, setSnapshot] = useState(null);
  const [submission, setSubmission] = useState("idle");
  const [submissionError, setSubmissionError] = useState("");

  const token = useCallback(
    () => getWorkflowToken(workflowRunId),
    [workflowRunId]
  );

  const {
    connectionStatus,
    runStatus,
    messages,
    error: connectionError,
  } = useRealtime({
    channel: workflowChannel({ workflowRunId }),
    topics: TOPICS,
    token,
    pauseOnHidden: false,
    autoCloseOnTerminal: false,
    historyLimit: 100,
  });

  const progress = messages.byTopic.progress?.data;
  const failure = messages.byTopic.failure?.data.message;

  const failed = Boolean(failure) || runStatus === "failed";

  const terminal =
    failed ||
    runStatus === "cancelled" ||
    progress?.status === "completed";

  const status = failed
    ? "failed"
    : progress?.status === "completed"
      ? "completed"
      : runStatus === "cancelled"
        ? "cancelled"
        : progress?.status ?? submission;

  const trace = progress?.trace ?? [];

  async function runWorkflow() {
    if (
      !ready ||
      snapshot ||
      connectionStatus !== "open"
    ) {
      return;
    }

    let payload;

    try {
      payload = prepareExecution({
        workflow: getWorkflow(),
        input,
      });
    } catch (error) {
      setSubmissionError(error.message);
      return;
    }

    setSnapshot(payload);
    setSubmission("submitting");
    setSubmissionError("");

    try {
      const response = await fetch("/api/workflows/runs", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          workflowRunId,
          ...payload,
        }),

        signal: AbortSignal.timeout(15_000),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Submission failed.");
      }

      setSubmission("queued");
    } catch (error) {
      setSubmission("unconfirmed");

      setSubmissionError(
        ["TimeoutError", "AbortError"].includes(error.name)
          ? "Submission was not confirmed. Check Inngest before starting another run."
          : error.message +
              " Check Inngest before starting another run."
      );
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Connection: {connectionStatus} · Run: {status}
      </p>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={runWorkflow}
          disabled={
            !ready ||
            !input.trim() ||
            Boolean(snapshot) ||
            connectionStatus !== "open"
          }
        >
          Run workflow
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onNewRun}
          disabled={
            submission === "submitting" ||
            (Boolean(snapshot) &&
              !terminal &&
              !submissionError)
          }
        >
          Prepare another run
        </Button>
      </div>

      {connectionError && (
        <p role="alert" className="text-sm text-red-600">
          {connectionError.message}
        </p>
      )}

      {submissionError && (
        <p role="alert" className="text-sm text-red-600">
          {submissionError}
        </p>
      )}

      {failed && (
        <p role="alert" className="text-sm text-red-600">
          {failure ||
            "Workflow failed. Open Inngest for the error details."}
        </p>
      )}

      <p className="break-all text-xs text-muted-foreground">
        Run reference: {workflowRunId}
      </p>

      {snapshot && (
        <div className="space-y-3">
          <h2 className="font-semibold">
            Execution snapshot
          </h2>

          <p className="break-words text-sm">
            Input used: {snapshot.input}
          </p>

          <ExecutionCanvas
            workflow={snapshot.workflow}
            progress={progress}
            failed={failed}
          />

          <p className="text-xs text-muted-foreground">
            Blue: running · Green: completed · Red: failed
          </p>

          <h2 className="font-semibold">Execution log</h2>

          {trace.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Waiting for the first decision.
            </p>
          ) : (
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {trace.map((record) => (
                <li key={record.nodeId}>
                  {record.title} →{" "}
                  <strong>{record.answer}</strong>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Keep this page open for live updates. If the
        connection is lost, inspect the full run in{" "}
        <a
          href="http://localhost:8288"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          Inngest
        </a>
        .
      </p>
    </div>
  );
}

export default function RunPanel({ getWorkflow, ready }) {
  const [input, setInput] = useState(
    "I was charged twice for my subscription. Please help me get a refund."
  );

  const [workflowRunId, setWorkflowRunId] = useState(null);

  function prepareRun() {
    setWorkflowRunId(crypto.randomUUID());
  }

  return (
    <section className="space-y-4 rounded-xl border p-4">
      <label
        htmlFor="workflow-input"
        className="block font-medium"
      >
        Message to evaluate
      </label>

      <Textarea
        id="workflow-input"
        value={input}
        maxLength={4000}
        onChange={(event) => setInput(event.target.value)}
        style={{ height: 90, fieldSizing: "fixed" }}
      />

      {!workflowRunId ? (
        <Button
          type="button"
          onClick={prepareRun}
          disabled={!ready}
        >
          Connect live updates
        </Button>
      ) : (
        <LiveRun
          key={workflowRunId}
          workflowRunId={workflowRunId}
          input={input}
          ready={ready}
          getWorkflow={getWorkflow}
          onNewRun={prepareRun}
        />
      )}
    </section>
  );
}