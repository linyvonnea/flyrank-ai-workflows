export const START_NODE_ID = "start";
export const STORAGE_KEY = "flyrank-ai-workflow-v1";
export const MAX_NODES = 20;

export function createDecisionNode(id, title, prompt, position) {
  return {
    id,
    type: "decision",
    position,
    data: { title, prompt },
    deletable: id !== START_NODE_ID,
  };
}

export function createBranchEdge({ source, target, sourceHandle }) {
  const answer = sourceHandle;
  const color = answer === "YES" ? "#16a34a" : "#dc2626";

  return {
    id: "edge-" + source + "-" + answer,
    source,
    target,
    sourceHandle: answer,
    targetHandle: "in",
    type: answer,
    label: answer,
    data: { answer },
    style: { stroke: color, strokeWidth: 2 },
    markerEnd: { type: "arrowclosed", color },
    labelStyle: { fill: color, fontWeight: 700 },
    labelBgStyle: { fill: "#ffffff" },
  };
}

export function createStarterWorkflow() {
  return {
    nodes: [
      createDecisionNode(
        "start",
        "Start",
        "Is this a support request?",
        { x: 360, y: 0 }
      ),
      createDecisionNode(
        "support",
        "Support",
        "Does this support request involve billing?",
        { x: 80, y: 320 }
      ),
      createDecisionNode(
        "sales",
        "Sales",
        "Is the message asking about buying a subscription?",
        { x: 640, y: 320 }
      ),
    ],
    edges: [
      createBranchEdge({
        source: "start",
        target: "support",
        sourceHandle: "YES",
      }),
      createBranchEdge({
        source: "start",
        target: "sales",
        sourceHandle: "NO",
      }),
    ],
  };
}

export function canConnect(connection, nodes, edges) {
  const { source, target, sourceHandle, targetHandle } = connection;
  const ids = new Set(nodes.map((node) => node.id));

  if (
    !ids.has(source) ||
    !ids.has(target) ||
    source === target ||
    target === START_NODE_ID ||
    !["YES", "NO"].includes(sourceHandle) ||
    targetHandle !== "in"
  ) {
    return false;
  }

  if (
    edges.some(
      (edge) =>
        edge.source === source &&
        edge.sourceHandle === sourceHandle
    )
  ) {
    return false;
  }

  const pending = [target];
  const visited = new Set();

  while (pending.length) {
    const current = pending.pop();

    if (current === source) return false;
    if (visited.has(current)) continue;

    visited.add(current);

    for (const edge of edges) {
      if (edge.source === current) pending.push(edge.target);
    }
  }

  return true;
}

export function serializeWorkflow(nodes, edges, viewport) {
  return {
    version: 1,
    startNodeId: START_NODE_ID,
    viewport,
    nodes: nodes.map((node) => ({
      id: node.id,
      position: {
        x: node.position.x,
        y: node.position.y,
      },
      data: {
        title: node.data.title,
        prompt: node.data.prompt,
      },
    })),
    edges: edges.map((edge) => ({
      source: edge.source,
      target: edge.target,
      answer: edge.sourceHandle,
    })),
  };
}

export function restoreWorkflow(value) {
  if (
    value?.version !== 1 ||
    value.startNodeId !== START_NODE_ID ||
    !Array.isArray(value.nodes) ||
    !Array.isArray(value.edges) ||
    value.nodes.length < 1 ||
    value.nodes.length > MAX_NODES ||
    value.edges.length > value.nodes.length * 2
  ) {
    throw new Error("Invalid workflow format.");
  }

  const ids = new Set();

  const nodes = value.nodes.map((node) => {
    if (
      typeof node?.id !== "string" ||
      !/^[A-Za-z0-9_-]{1,80}$/.test(node.id) ||
      ids.has(node.id) ||
      !Number.isFinite(node.position?.x) ||
      !Number.isFinite(node.position?.y) ||
      typeof node.data?.title !== "string" ||
      node.data.title.length > 80 ||
      typeof node.data?.prompt !== "string" ||
      node.data.prompt.length > 2000
    ) {
      throw new Error("Invalid or duplicate node.");
    }

    ids.add(node.id);

    return createDecisionNode(
      node.id,
      node.data.title,
      node.data.prompt,
      node.position
    );
  });

  if (!ids.has(START_NODE_ID)) {
    throw new Error("The workflow needs its Start node.");
  }

  const edges = [];

  for (const edge of value.edges) {
    const connection = {
      source: edge?.source,
      target: edge?.target,
      sourceHandle: edge?.answer,
      targetHandle: "in",
    };

    if (!canConnect(connection, nodes, edges)) {
      throw new Error(
        "Invalid connection, duplicate branch, or cycle."
      );
    }

    edges.push(createBranchEdge(connection));
  }

  const viewport = value.viewport;

  if (
    !Number.isFinite(viewport?.x) ||
    !Number.isFinite(viewport?.y) ||
    !Number.isFinite(viewport?.zoom) ||
    viewport.zoom < 0.2 ||
    viewport.zoom > 2
  ) {
    throw new Error("Invalid viewport.");
  }

  return { nodes, edges, viewport };
}