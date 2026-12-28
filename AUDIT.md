# Engineering audit

## Initial specification

- Intent and acceptance criteria recorded in [SPEC.md](SPEC.md).
- The official case pack and Session 4 project material establish the role profiles, sequence, formats and definition of done. The course program and submission page establish the repository, audit and deadlines.
- [DESIGN.md](DESIGN.md) records the choice of a static interface, thin Node server, OpenRouter and a per-run user key for public hosting. A controlled-input single-case workflow keeps the evidence boundary inspectable.
- Context starts with [CLAUDE.md](CLAUDE.md) and [AGENTS.md](AGENTS.md). The initial commit precedes any implementation run.
- Source checks completed. Implementation, tests and deployment have yet to run.

## OpenCode setup

- OpenCode 1.19.6 was installed in the workspace. Automatic review denied the initial attempted invocation that would have attached private course material to a hosted model. That invocation never started.
- A separate checkout contained only a newly written generic specification and synthetic data requirements. Its first OpenCode session began after the initial documentation commit and returned a free-usage-limit error before any code changes.
- A pre-run commit records the retry with a local Ollama model. The source case and role mapping are prepared separately on this machine.
- The first local run reached Ollama but failed with a context-length error before edits. The retry uses a loopback-only Ollama instance with a larger context and cloud disabled.
- The expanded-context run reached local inference but repeatedly attempted blocked shell searches. It was stopped before changes. The next turn narrows the task to one module with the contract supplied inline.

## Course data

- Prepared the production input locally from the official charge sheet and role profiles. The case maps the eight agreed facts to stable IDs and includes all six open questions. A Node assertion check passed for those counts, fact ID uniqueness, and the four advocate and three judge identities.
- The published project data paraphrases the official profiles and record. The original attachments stay outside the repository and outside the coding model context.
- The narrow Qwen generation turn reached its allowed output length and produced no source text. Queued turns with that model were stopped. The same source-free contracts now run locally on a model without a reasoning-output mode.
- The API increment is scoped to input validation, the bounded provider adapter and shared HTTP response mapping. The retry uses Qwen through a localhost adapter that sets the model's supported no-reasoning parameter. The adapter records no request bodies.
- Granite generated a syntactically valid module. Review rejected it because it omitted the injected provider, introduced placeholder rulings and failed the role-array contract. It never entered the project repository. The retry specifies the exact call and stage algorithm.
- The no-reasoning Qwen API draft used a nonexistent dependency, attempted to log credential data, and did not enforce canonical input. It was rejected before execution. Its engine draft mixed TypeScript into the ESM file, used synthetic roles in the production path, and failed `node --check`. Neither draft entered Git.
- GitHub CLI's device authorization expired. No public repository was created. An existing Vercel account was confirmed without deploying any draft.
- The no-reasoning UI draft combined files into one HTML document and interpolated model text with `innerHTML`. It was rejected. The next local iteration uses a coding-specialized model and narrower file-level contracts.
- The local server draft also failed `node --check`. It was excluded. Provider payload and HTTP parsing are now separate, small OpenCode tasks so each can be tested in isolation.

## User-requested stop

- The active OpenCode turns and the project-specific inference processes were stopped on request. Scratch logs and generated drafts remain in the workspace's work directory. The local Git repository contains only the reviewed material and configuration.
- The final model turns were interrupted before runtime verification. No completed app test, GitHub publication, or Vercel deployment is claimed.

## Resume from 2882e2c

- Rechecked the original asset pack and Session 4 definition of done. The existing charge-sheet and seven role entries preserve the case identity, evidence boundary, role split and philosophical frameworks. The expected output fields and isolation are specified in T1–T6.
- Updated the specification and design for server-side OpenRouter credentials, explicit mocks, a bounded run budget, and durable run records. The first implementation increment is the role engine and validation. Check it with a captured mock before adding transport, persistence or the interface.
- Use the workspace-local Qwen2.5-Coder model through OpenCode with generic contracts. The model's earlier turn was interrupted and had no verified result.
- The first resumed engine draft passed syntax checking but failed both fixture tests. It referenced an out-of-scope provider and started judges too early. It was excluded. The next turn isolates sequencing from validation.
- OpenCode generated the OpenRouter adapter. Its first fixture run exposed a factory signature mismatch, incomplete schemas, and incorrect cost parsing. During review I corrected those boundaries, disabled redirects and combined the two abort signals. Both mocked transport tests then passed. No OpenRouter request was made.
- OpenCode generated the local atomic-write store. Its factory and record ID differed from the contract and it omitted the deployed branch. During review I corrected the factory, used the supplied run ID and connected the private Blob SDK. The local cross-instance persistence fixture passed. Cloud storage remains unverified.
- OpenCode generated the sequencer and HTTP handler. Review corrected role selection, stage awaits, provider injection, terminal record writes, and explicit authorization and body limits. The validator generation repeatedly timed out in the local model queue, so I implemented the small pure validation boundary during review. The seven automated fixtures for role isolation, grounding, formats, usage, failures and persistence passed using captured mock responses.
- Reviewed OpenCode’s browser and stylesheet drafts. Corrected JSON submission, text-only rendering, judge/advocate separation, failure states and the responsive layout. The core fixtures passed before starting the evidence map.

## Local release verification

- OpenCode produced the local server and evidence-map drafts. During review I corrected the Node file API, route and MIME allowlist, and the links from official evidence IDs to both advocates and judges.
- `npm test` passed seven tests with explicit mock responses. The captured calls proved four advocate contexts finish before any of the three judge contexts and that judges receive the advocate arguments without peer rulings. The validation tests rejected invalid verdicts, unknown facts, extra fields, wrong argument counts and overlong closings. The HTTP fixture verified success and failure records. The transport and persistence tests used no live service.
- Local browser verification with a mocked OpenRouter response rendered three equal columns on desktop, one column at 390 px, four advocate sections, all seven usage rows, and the evidence map. The Jon Snow backlink opened its disclosure and focused the cited claim. A separate preview without an OpenRouter key showed the explicit configuration failure with zero verdict cards and an enabled retry.
- The supplied GitHub remote is connected. The device code expired and a noninteractive push dry run failed for missing credentials. No push or deployment is claimed. Vercel is configured and the README records the steps to provision private storage and perform the live smoke test with the instructor's key.

## Final courtroom integration

- Reviewed the supplied Gemini frontend as prototype material. It contains synthetic role outputs, timers, evidence IDs and telemetry. Retain its design and assets, connect its status displays to live events, and remove synthetic results from the public UI.
- Plan: verify the OpenRouter role roster, add bounded model routing and honest progress in the existing engine, connect the prototype, test both modes and replay with explicit mock transport, then prepare deployment and verify GitHub access.

- After separate pre-run commits, OpenCode generated the two-mode model plan and browser NDJSON reader with the local coding model. Review corrected mode defaults, unique-model validation and structured HTTP error handling. The integration kept the prototype layout, character assets and motion. It removed fabricated status, verdict and telemetry data and kept the official case module.
- Build and eleven tests passed. Tests captured identical inputs across V1 and V2, one and seven reported models respectively, zero judge opinions in progress messages, a bounded transient retry, credits failures, cross-instance quota claims, and rejection of non-live recordings. The browser verified all seven character assets, the live stage progression, independent seals, seven model names in V2, no recording when none exists, and explicit missing-key failure. Both browser hearings used mocked responses and no OpenRouter charges.
- Vercel CLI authentication was confirmed and no matching project existed. Automatic approval rejected creating and publishing a production project without explicit production approval. No Vercel production project was created. GitHub push still requires write authentication.

## Final release verification

- Revisited the signed-in [Projects](https://theagentic.work/projects) and [program](https://theagentic.work/program) pages and compared the role fields and definition of done with the instructor's case pack and Session 4 deck. The program explicitly requires one model in V1 and seven distinct models in V2, the same app and repository, a public repo, a deployed URL, a maintained context file, and a pre-run commit for every agent run. The current final deadline is 29 December 2026 at 23:55 IST. The Tribunal accounts for 50% of the course grade.
- Published commit `89e950f` to the [production alias](https://the-moral-verdict.vercel.app) with explicit deployment authorization. Vercel reported READY and the public alias responded with the courtroom. Production credentials and live hearing verification are tracked separately from local mock results.
- Production assets and the function returned HTTP 200 for the courtroom assets and an explicit configuration failure for attempted live runs without a key. Created a private replay store and installed a separate, randomly generated server-side run access code. Automatic approval rejected connecting the store with a durable read-write token. Use Vercel's narrower OIDC connection and update the store adapter before redeployment.
- Connected private production Blob storage with OIDC and verified that Vercel exposes BLOB_STORE_ID. OpenCode generated the credential selection module after the preceding commit. Wired its options into Blob reads, writes and quota claims. All 13 tests passed, including the OIDC preference and configuration failure test.
- Deployed commit `db4c8b2` to the production alias. Both production replay routes now return the expected 404 no-recording response using the connected store. A request to start a hearing returned the expected 503 configuration response. At the final credential check, Vercel listed the Blob store and run access secret but no OpenRouter key. No paid calls, genuine recordings, authenticated GitHub push, or portal submission are claimed.

## Scroll-first redesign

- Reviewed the reference site's continuous flow from case question to charge disclosure, mode selection, separate ruling cards and defense/prosecution briefs. Preserve that information hierarchy in a new warm, editorial visual treatment using our existing artwork. No reference assets, source code, or paid hearing outputs were used.
- Plan: keep the live and replay API contract and independent role validator. Replace scene navigation with document anchors and reading sections; use inline status, expandable source evidence and a quiet usage disclosure. Verify desktop and mobile, both model modes through mocks, and production publication.
- OpenCode drafted the error mapping after the pre-run commit. Review replaced raw messages with fixed stage and nested issue messages and added a regression check. Implemented the document layout, streamed role updates, citation navigation and optional usage against the existing API. Compared the desktop and 390 px layouts with the reference. The browser showed three independent desktop rulings, four briefs, one mobile ruling column without horizontal page overflow, and zero verdicts on missing-key failure. Corrected the usage table structure and sticky-header offset after the browser checks.

## Restore our courtroom entrance

- Intent: merge the original two-leaf door opening with the scroll-first hearing. Preserve the current color palette, chapter layout, and backend. Scope the animation to the hero and keep direct links and reduced-motion navigation immediate.
- Plan: reuse our original door images and hinge motion. Add a small, progressively enhanced entrance controller, verify normal and bypass paths in the browser, then publish to the same production alias.
- The first OpenCode response supplied only a call site and tried to import the file from itself. It was excluded. The next turn is limited to a pure enhancement for the committed hero markup.
- The second OpenCode draft supplied an entrance controller. During review I corrected its link binding, direct-link bypass and skip behavior. The local server serves the controller and original artwork.
- The build and all 14 automated tests passed. In the local browser, the entrance started closed, opened on activation, led to the hearing, and rendered three independent V1 verdicts using the labelled mock fixture. Direct hearing links and the skip link bypassed the reveal. No paid API calls were made.

## Direct public hearings

- The project owner requested one-click hearings. The existing server required an extra access code even with the configured OpenRouter key. The reference uses one start action and visible participant progress.
- Plan to remove the second credential across browser and API, keep the official case and quota checks, and show seven live participant states with incoming arguments and independent sealed judgments. Use OpenCode for the progress logic, then verify both modes, failure states, replays and deployment.
- Removed the access field, header and server check. The build and 15 tests passed, including public starts in a simulated Vercel environment and denial at the quota. Deployed 0d39604 and verified the first genuine V1 recording (5e62d6c4-f5ef-4f80-a969-1e4a7e26ffa0). Seven calls cost $0.0091036. All seven outputs passed validation and matched the stored replay.
- The first V2 run stopped before judges. Mistral 5 Flash and Qwen 3.8 Flash both reached 1,200 completion tokens with invalid outputs. Four attempts cost $0.003048714. Keep the same cap and select structured-output endpoints without extended reasoning for those seats and the three judges. Preserve the successful Jon and Tyrion routes and both modes’ protocol.
- The next V2 run on cd11d2b passed the advocate stage. The duty judge returned a parsed object that failed local validation. Seven attempts cost $0.006512132 and the endpoint withheld the verdicts. Change that judge to GPT-4.1 nano and constrain fact IDs to the official catalog in both response schemas. Keep the local validator intact.
- OpenCode generated the completed, sealed and failed role counts. Review changed the captions to name each stage. Connected seven portrait links, elapsed time, incoming validated positions, direct recording links and the completed bench to the hearing. The original door action now scrolls through to setup. Browser checks with explicit mocks verified V1 writing states, the V2 transition from four briefs to three judgments at 390 px without overflow and the missing-key message.
- Published d81a7a9. The final V2 run (9149cc5c-df26-47d6-b19d-fcaa139e582e) streamed four completed advocates followed by three judges. Seven distinct models returned validated responses in seven attempts for $0.005690036. The saved replay matched all seven outputs. Total reported cost across the four authorized live checks was $0.024354482.
- Build and all 16 automated tests passed. In the production browser, both recording controls and both direct links showed the labelled results. The V2 reasoning link for F02 opened the official charge sheet at the cited fact. The successful V1 run preceded the additional provider-side citation constraint. The final build was verified with its saved V1 replay. Live output can still fail validation, and failed starts count toward the daily limit.
