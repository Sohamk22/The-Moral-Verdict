# Design

## Architecture

Use Node.js 24 with native fetch and node:test. Serve a static HTML/CSS/ES module UI with a single same-origin hearing and replay endpoint. Keep the core orchestrator independent of HTTP and inject a provider for deterministic tests. Deploy the public static files and Node function together on Vercel if an authorized account is available. Use OpenRouter with schema-compatible models and centrally record call metadata. Route the same seven roles through one configured model in V1 or seven distinct configured models in V2. Derive estimated cost from provider usage when available, with a documented estimate or unavailable value otherwise.

Browser holds run results in memory. A single fixed evidence catalog is the source for the charge sheet, role input, validation and evidence links. Published prompts faithfully encode the course profiles. Public repository assets contain only the project data needed for the app. Read OPENROUTER_API_KEY on the server only. A public start action consumes a server-side daily slot before any paid request. Keep credentials out of browser storage, logs, responses and persisted records. Persist one JSON record per run using private Vercel Blob on Vercel and atomic local file writes in development. Save the initial running state and replace it with a terminal state. Capture budget counters independently of the protocol. Enforce seven initial calls and at most one shared retry, a total deadline, bounded inputs and max output tokens, plus OpenRouter routing price limits. Keep request size, per-call timeout, output and concurrency bounded. Stop before judges if an advocate fails. If a stage starts several requests, collect every attempted call's metadata even on failure.

## User flow and hierarchy

The original two-leaf courtroom entrance opens over the hero before revealing the hall. It uses the existing warm palette and leaves the document scrollable. Deep links and reduced-motion navigation lead directly to the content. A continuous document introduces the case, expands the official record on request, then offers version selection and one primary hearing action. The independent three-column bench follows, with separately grouped defense and prosecution briefs below. Use sticky chapter links, native disclosures, readable cards and citations back to the charge sheet. On narrow screens sections and verdicts stack in reading order. The current stage is announced inline, validated briefs appear as they finish, and partial results never unlock verdicts. The project uses its own warm paper, burgundy accent and character artwork.

## Verification

Run node:test through the normal API/core boundaries. Capture and inspect requests for isolation and order. Exercise invalid citations and malformed outputs, failure propagation, unknown telemetry, browser rendering, narrow layout and evidence navigation. Run the live workflow with an authorized key when available and inspect actual evidence relevance without changing the judges' outputs. Record exact checks and observed outcomes in the audit.

The application has a single case route and a run action on the same screen. Evidence claims use stable IDs derived from the role and field position. The map can link back to a claim inside an advocate disclosure. The interface renders every model-generated string as text.

Static files use an explicit allowlist in local development. The deployment serves the public directory and routes the separate run function to the same HTTP handling code.

On rerun, clear the previous results when the new submission starts. Restore the run control after a failure and surface any usage records already captured.

The HTTP boundary validates the body size, content type and canonical case before it creates the provider. Outbound requests use a fixed endpoint with redirects disabled. The handler returns a generic error and preserves the panel's per-call metadata when a stage fails.

The initial interface shows the charge sheet and controls for convening or replaying a hearing. The verdict scrolls expose a link to the specific persistent record when returned. The protocol appears only after successful verification of all roles. The hearing needs only a version and a start click. Seven portraits show who is preparing, finished or unavailable. Show validated positions in the chamber as they arrive. Lead readers to the saved rulings when complete.

## Live and recorded hearings

The browser receives newline-delimited progress events. Both versions share the same charge sheet, role prompts and validation. The frontend displays completed advocates during the hearing, and protects sealed partial judicial outputs until the backend saves all three validated rulings. The recorded-hearing action reads durable results without an OpenRouter call. Usage stays in an optional disclosure.
