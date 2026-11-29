"use client";

import { Handle, Position, useReactFlow } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { START_NODE_ID } from "@/lib/workflow/graph";

export default function DecisionNode({ id, data, selected }) {
  const { updateNodeData, deleteElements } = useReactFlow();
  const isStart = id === START_NODE_ID;

  return (
    <div
      className={
        "relative w-[280px] rounded-xl border-2 bg-background p-4 text-foreground shadow-sm " +
        (selected
          ? "border-blue-600 ring-2 ring-blue-100"
          : "border-border")
      }
    >
      {!isStart && (
        <Handle
          type="target"
          position={Position.Top}
          id="in"
        />
      )}

      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">
          {isStart ? "START" : "AI DECISION"}
        </span>

        {!isStart && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="nodrag"
            onClick={() => deleteElements({ nodes: [{ id }] })}
          >
            Delete
          </Button>
        )}
      </div>

      <label
        className="mb-1 block text-xs"
        htmlFor={id + "-title"}
      >
        Name
      </label>

      <Input
        id={id + "-title"}
        className="nodrag nopan"
        value={data.title}
        maxLength={80}
        onChange={(event) =>
          updateNodeData(id, { title: event.target.value })
        }
      />

      <label
        className="mb-1 mt-3 block text-xs"
        htmlFor={id + "-prompt"}
      >
        Yes/no question
      </label>

      <Textarea
        id={id + "-prompt"}
        className="nodrag nopan nowheel resize-none"
        style={{ height: 110, fieldSizing: "fixed" }}
        value={data.prompt}
        maxLength={2000}
        placeholder="Write a question the model can answer YES or NO."
        onChange={(event) =>
          updateNodeData(id, { prompt: event.target.value })
        }
      />

      <div className="mt-3 grid grid-cols-2 text-center text-xs font-bold">
        <span className="text-green-600">YES</span>
        <span className="text-red-600">NO</span>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        id="YES"
        style={{ left: "25%", background: "#16a34a" }}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        id="NO"
        style={{ left: "75%", background: "#dc2626" }}
      />
    </div>
  );
}