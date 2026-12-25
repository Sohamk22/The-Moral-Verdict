# Design

## Architecture

Use Node.js 24 with native fetch and node:test. Serve a static HTML/CSS/ES module UI with a single same-origin hearing and replay endpoint. Keep the core orchestrator independent of HTTP and inject a provider for deterministic tests. Deploy the public static files and Node function together on Vercel if an authorized account is available. Use OpenRouter with schema-compatible models and centrally record call metadata. Route the same seven roles through one configured model in V1 or seven distinct configured models in V2. Derive estimated cost from provider usage when available, with a documented estimate or unavailable value otherwise.

Browser holds run results in memory. A single fixed evidence catalog is the source for the charge sheet, role input, validation and evidence links. Published prompts faithfully encode the course profiles. Public repository assets contain only the project data needed for the app. Read OPENROUTER_API_KEY on the server only. Use a separate application run token for access to the deployed paid run endpoint. Keep credentials out of browser storage, logs, responses and persisted records. Persist one JSON record per run using private Vercel Blob on Vercel and atomic local file writes in development. Save the initial running state and replace it with a terminal state. Capture budget counters independently of the protocol. Enforce seven initial calls and at most one shared retry, a total deadline, bounded inputs and max output tokens, plus OpenRouter routing price limits. Keep request size, per-call timeout, output and concurrency bounded. Stop before judges if an advocate fails. If a stage starts several requests, collect every attempted call's metadata even on failure.

## User flow and hierarchy

The original doors, parchment case scroll, actors, animated court, evidence tome, independent bench and wax-sealed verdicts define the interaction. Select the mode and choose live hearing or recording at the scroll. In a live hearing, the current stage and model progress appear in the existing courtroom. Validated advocates become selectable as their results arrive. Navigation is available while models execute. The verdict scene remains unavailable until the terminal protocol is persisted. On failure the notice explains the cause and the user can revisit validated briefs, telemetry or available recordings. Nothing is presented as a substitute verdict.

A replay uses a stored result and recorded telemetry without paid calls. Both verdict seals and evidence links work during replay. Keep visual motion settings, keyboard-accessible buttons and muted-by-default audio from the prototype. Local styles are compiled from the prototype's pinned Tailwind 3.4.17 utilities. The original raster assets are extracted into runtime files without re-encoding.

## Verification

Run node:test through the normal API/core boundaries. Capture and inspect requests for isolation and order. Exercise invalid citations and malformed outputs, failure propagation, unknown telemetry, browser rendering, narrow layout and evidence navigation. Run the live workflow with an authorized key when available and inspect actual evidence relevance without changing the judges' outputs. Record exact checks and observed outcomes in the audit.

The application has a single case route and a run action on the same screen. Evidence claims use stable IDs derived from the role and field position. The map can link back to a claim inside an advocate disclosure. The interface renders every model-generated string as text.

Static files use an explicit allowlist in local development. The deployment serves the public directory and routes the separate run function to the same HTTP handling code.

On rerun, clear the previous results when the new submission starts. Restore the run control after a failure and surface any usage records already captured.

The HTTP boundary validates the body size, content type and canonical case before it creates the provider. Outbound requests use a fixed endpoint with redirects disabled. The handler returns a generic error and preserves the panel's per-call metadata when a stage fails.

The initial interface shows the charge sheet and controls for convening or replaying a hearing. The verdict scrolls expose a link to the specific persistent record when returned. The protocol appears only after successful verification of all roles. The application access code is optional in local development and required for live Vercel runs. The code is kept in the current page and sent in a dedicated request header.

## Supplied courtroom and runtime contract

Preserve the attached prototype's visual layers and original assets. Replace only mock data, timers, telemetry and simulated faults. Read the canonical case from the shared module and keep the prototype's actor identifiers mapped to official backend role IDs. Either mode goes through the same engine. Only model selection changes.

Stream live status and validated advocate briefs as newline-delimited JSON. Judges begin after all four briefs validate. Their individual status may update while the verdicts stay sealed until a complete result has been persisted. Keep a separate recorded-hearing action on the case scroll. A replay uses its stored mode, transcript and telemetry without an API key. Disable duplicate submissions, surface configuration and budget failures, and preserve safe partial results.
