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

Open the frontend and click Test Inngest.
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

## Current progress

Phase 1 configures the frontend, canvas, model client, and local
background execution.

Phase 2 adds editable prompts and YES/NO connections.
Phase 3 executes the graph using model decisions.
Phase 4 adds execution visibility and usability improvements.