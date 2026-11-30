"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  SmoothStepEdge,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import { Button } from "@/components/ui/button";
import DecisionNode from "./decision-node";
import RunPanel from "./run-panel";
import WorkflowFileControls from "./workflow-file-controls";

import {
  STORAGE_KEY,
  MAX_NODES,
  createDecisionNode,
  createBranchEdge,
  createStarterWorkflow,
  canConnect,
  serializeWorkflow,
  restoreWorkflow,
} from "@/lib/workflow/graph";

const initialWorkflow = createStarterWorkflow();
const nodeTypes = { decision: DecisionNode };
const edgeTypes = {
  YES: SmoothStepEdge,
  NO: SmoothStepEdge,
};

export default function WorkflowEditor() {
  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialWorkflow.nodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialWorkflow.edges);

  const [flow, setFlow] = useState(null);
  const [message, setMessage] = useState(
    "Edit the questions, then choose Save locally to keep your changes."
  );

  const canvasRef = useRef(null);

  const isValidConnection = useCallback(
    (connection) => canConnect(connection, nodes, edges),
    [nodes, edges]
  );

  const onConnect = useCallback(
    (connection) => {
      setEdges((current) =>
        canConnect(connection, nodes, current)
          ? [...current, createBranchEdge(connection)]
          : current
      );
    },
    [nodes, setEdges]
  );

  function addNode() {
    if (!flow || nodes.length >= MAX_NODES) return;

    const rect = canvasRef.current.getBoundingClientRect();

    const center = flow.screenToFlowPosition({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });

    const node = createDecisionNode(
      "node-" + crypto.randomUUID(),
      "Decision " + (nodes.length + 1),
      "",
      {
        x: center.x - 140,
        y: center.y - 100,
      }
    );

    setNodes((current) => [...current, node]);

    setMessage(
      "Node added. Write its yes/no question and drag it into place."
    );
  }

  function saveWorkflow() {
    if (!flow) return;

    try {
      const value = serializeWorkflow(
        nodes,
        edges,
        flow.getViewport()
      );

      restoreWorkflow(value);

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(value)
      );

      setMessage(
        "Saved locally. After refreshing, choose Load saved to restore it."
      );
    } catch (error) {
      setMessage("Could not save: " + error.message);
    }
  }

  function loadWorkflow() {
    if (!flow) return;

    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) {
        setMessage(
          "There is no saved workflow in this browser yet."
        );
        return;
      }

      const restored = restoreWorkflow(JSON.parse(saved));

      setNodes(restored.nodes);
      setEdges(restored.edges);
      flow.setViewport(restored.viewport);

      setMessage("Saved workflow loaded.");
    } catch (error) {
      setMessage("Could not load: " + error.message);
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">
            AI Workflow Builder
          </h1>

          <p className="text-sm text-muted-foreground">
            Connect YES and NO paths between your decision nodes.
          </p>
        </div>

        <Link className="text-sm underline" href="/setup">
          Setup check
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={addNode}
          disabled={!flow || nodes.length >= MAX_NODES}
        >
          Add decision node
        </Button>

        <Button
          variant="outline"
          onClick={saveWorkflow}
          disabled={!flow}
        >
          Save locally
        </Button>

        <Button
          variant="outline"
          onClick={loadWorkflow}
          disabled={!flow}
        >
          Load saved
        </Button>

        <span className="text-sm text-muted-foreground">
          {nodes.length}/{MAX_NODES} nodes
        </span>
      </div>

      <p
        className="text-sm text-muted-foreground"
        aria-live="polite"
      >
        {message}
      </p>
        <WorkflowFileControls
        ready={Boolean(flow)}
        getWorkflow={() =>
            serializeWorkflow(
            nodes,
            edges,
            flow.getViewport()
            )
        }
        onLoad={(restored) => {
            setNodes(restored.nodes);
            setEdges(restored.edges);
            flow.setViewport(restored.viewport);
            setMessage("Imported workflow loaded into the editor.");
        }}
        />
    <RunPanel
        ready={Boolean(flow)}
        getWorkflow={() =>
          serializeWorkflow(
            nodes,
            edges,
            flow.getViewport()
          )
        }
      />

      <div
        ref={canvasRef}
        className="overflow-hidden rounded-xl border"
        style={{ width: "100%", height: 650 }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          isValidConnection={isValidConnection}
          onInit={setFlow}
          edgesReconnectable={false}
          deleteKeyCode={["Backspace", "Delete"]}
          minZoom={0.2}
          maxZoom={2}
          colorMode="light"
          fitView
        >
          <Background />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </div>

      <p className="text-sm text-muted-foreground">
        Drag a colored output dot to another node&apos;s top dot.
        Select an edge and press Delete or Backspace to remove it.
        Each answer can have one outgoing path.
        Connections must stay acyclic.
      </p>
    </main>
  );
}