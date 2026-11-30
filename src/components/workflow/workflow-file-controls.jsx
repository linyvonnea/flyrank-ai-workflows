"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { restoreWorkflow } from "@/lib/workflow/graph";

export default function WorkflowFileControls({
  ready,
  getWorkflow,
  onLoad,
}) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function exportWorkflow() {
    try {
      const value = getWorkflow();

      restoreWorkflow(value);

      const blob = new Blob(
        [JSON.stringify(value, null, 2)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(blob);

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      const link = document.createElement("a");

      link.href = url;
      link.download = "workflow.json";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setMessage("Workflow exported.");
    } catch (error) {
      setMessage("Export failed: " + error.message);
    }
  }

  async function importWorkflow(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setBusy(true);
    setMessage("");

    try {
      if (file.size > 100_000) {
        throw new Error("The file must be under 100 KB.");
      }

      const value = JSON.parse(await file.text());
      const restored = restoreWorkflow(value);

      onLoad(restored);

      setMessage(
        "Workflow imported. Choose Save locally to keep it."
      );
    } catch (error) {
      setMessage("Import failed: " + error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!ready || busy}
          onClick={exportWorkflow}
        >
          Export JSON
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={!ready || busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Importing..." : "Import JSON"}
        </Button>

        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={importWorkflow}
        />
      </div>

      <p
        className="text-sm text-muted-foreground"
        aria-live="polite"
      >
        {message}
      </p>
    </div>
  );
}