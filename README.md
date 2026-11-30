This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


# FlyRank AI Workflows

A visual AI workflow application. Decision nodes will return YES or NO,
and Inngest will execute the selected path.

## Stack

- Next.js App Router with JavaScript
- React Flow 12
- Inngest SDK 4
- OpenAI SDK with an OpenRouter-compatible configuration
- Tailwind CSS and shadcn/ui

## Setup

Use Node.js 22+.

```bash
npm ci
cp .env.example .env.local
```

Fill LLM_API_KEY privately in .env.local.
The Phase 1 setup check makes no model calls.

## Run locally

Terminal 1:

```bash
npm run dev -- --port 3001
```

Terminal 2:

```bash
npx --ignore-scripts=false inngest-cli@latest dev --no-discovery -u http://localhost:3001/api/inngest
```

Frontend: http://localhost:3001

Inngest dashboard: http://localhost:8288

## Verify Phase 1

Open http://localhost:3001/setup and click Test Inngest.

The API returns 202 when the event is accepted.

In the Inngest dashboard, confirm that setup-check completes its
verify-setup step.

## Structure

| Location | Purpose |
| --- | --- |
| src/app | Pages and API routes |
| src/components/workflow | Workflow interface |
| src/components/ui | shadcn components |
| src/inngest | Background functions and client |
| src/lib/llm | Server-side model client |

## Visual editor — Phase 2

Open http://localhost:3001.

- Add decision nodes and edit their names and yes/no questions.
- Drag nodes to arrange the graph.
- Connect a green YES or red NO output to another node's top input.
- Select an edge and press Delete or Backspace to remove it.
- Use a node's Delete button to remove it and its connected edges.
- The Start node is the fixed entry point.
- Each answer can have one outgoing connection.
- Connections that create cycles are rejected.
- This demo supports up to 20 nodes.

Save locally stores one workflow in this browser's localStorage.
After refreshing, click Load saved to restore it.

The saved data contains node IDs, titles, prompts, positions,
YES/NO connections, and viewport. Saved data is validated before loading.
Blank prompts are allowed while drafting; execution validation comes
in Phase 3.

Graph helpers and the saved format are defined in
src/lib/workflow/graph.js.


## Execution — Phase 3

Enter a message in the editor and click Run workflow.

The frontend submits a graph snapshot and input to
POST /api/workflows/runs. The API validates both before sending
workflow/run.requested to Inngest.

Each visited node runs as a named Inngest step:
decision-<node-id>.

The model must return exactly YES or NO after trimming whitespace.
Invalid output fails the step.

The executor follows the edge whose answer matches the decision.
When that answer has no outgoing edge, execution finishes.

The completed Inngest output contains:
- workflowRunId
- executionOrder
- trace with each visited node's question and answer

Inspect execute-workflow in the local Inngest dashboard:
http://localhost:8288

Example inputs for the default graph:

Support:
"I was charged twice for my subscription. Please help me get a refund."

Expected path: start → support.

Sales:
"I would like to buy a subscription for my company. Can you share pricing?"

Expected path: start → sales.

The graph is validated again by the Inngest function.
Each run uses the graph snapshot submitted with its event.

Model calls have a 30-second timeout.
OpenAI SDK and Inngest automatic retries are explicitly disabled.
The workflow supports at most 20 visited nodes.

The common model instructions are versioned in
prompts/decision-v1.md. Questions and input are JSON-encoded
in a separate user message.

Live frontend execution feedback is planned for Phase 4.


## Phase 4: execution visibility and workflow files

Implemented:
- Live execution state on a separate React Flow snapshot.
- An ordered execution log with each node's YES/NO answer.
- Animated edges leading to the active node.
- Workflow JSON export and validated import.
- Visible connection, submission, and execution errors.

### Run a workflow

1. Start Next.js on port 3001 and the Inngest dev server.
2. Open http://localhost:3001.
3. Enter a message and click Connect live updates.
4. Wait for Connection: open, then click Run workflow.
5. Inspect the execution snapshot and ordered log.

The execution snapshot captures the graph and input at submission.
Later editor changes do not alter that run.

### Workflow files

Export JSON downloads the current graph and viewport.
Import JSON validates the file before replacing the editor state.
Use Save locally after importing to retain it in this browser.

### Limitations

Live updates are not a persistent browser history. Keep the page
open; use the Inngest dashboard for full execution details.
A disconnected viewer can miss updates.

This is a local development demo. Public hosting would require
authentication and ownership checks for execution requests and
realtime subscription tokens.



## Current progress

Completed:
- Phase 1: project setup and local Inngest execution.
- Phase 2: interactive graph editor and local persistence.

Next:
- Phase 3: run model decisions through Inngest.
- Phase 4: execution visibility and usability improvements.