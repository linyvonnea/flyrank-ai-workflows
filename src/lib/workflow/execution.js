import {
  MAX_NODES,
  restoreWorkflow,
  serializeWorkflow,
} from "./graph";

export function isWorkflowRunId(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

export function prepareExecution(payload) {
  if (
    typeof payload?.input !== "string" ||
    !payload.input.trim() ||
    payload.input.length > 4000
  ) {
    throw new Error(
      "input must contain 1–4000 characters of non-empty text."
    );
  }

  const graph = restoreWorkflow(payload.workflow);

  for (const node of graph.nodes) {
    if (!node.data.prompt.trim()) {
      throw new Error(
        "Write a question for node: " + (node.data.title || node.id)
      );
    }
  }

  return {
    input: payload.input.trim(),
    workflow: serializeWorkflow(
      graph.nodes,
      graph.edges,
      graph.viewport
    ),
  };
}

export async function traverseWorkflow({
  workflow,
  input,
  step,
  decide,
  publish = async () => null,
}) {
  const nodeMap = new Map(
    workflow.nodes.map((node) => [node.id, node])
  );

  const visited = new Set();
  const trace = [];

  let currentId = workflow.startNodeId;

  while (currentId) {
    if (visited.has(currentId) || trace.length >= MAX_NODES) {
      throw new Error(
        "Workflow traversal exceeded its limit or revisited a node."
      );
    }

    const node = nodeMap.get(currentId);

    if (!node) {
      throw new Error("Workflow node not found: " + currentId);
    }

    visited.add(currentId);

    await publish("active-" + node.id, {
      status: "running",
      activeNodeId: node.id,
      trace: [...trace],
    });

    const answer = await step.run(
      "decision-" + node.id,
      async () => {
        const value = await decide(node.data.prompt, input);

        if (!["YES", "NO"].includes(value)) {
          throw new Error("The decision must be YES or NO.");
        }

        return value;
      }
    );

    if (!["YES", "NO"].includes(answer)) {
      throw new Error("A saved step contains an invalid decision.");
    }

    trace.push({
      order: trace.length + 1,
      nodeId: node.id,
      title: node.data.title || node.id,
      question: node.data.prompt,
      answer,
    });

    await publish("result-" + node.id, {
      status: "running",
      activeNodeId: null,
      trace: [...trace],
    });

    const nextEdge = workflow.edges.find(
      (edge) =>
        edge.source === node.id &&
        edge.answer === answer
    );

    currentId = nextEdge?.target ?? null;
  }

  return trace;
}