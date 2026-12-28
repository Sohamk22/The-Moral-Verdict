# Tribunal AI specification

## Intent

Help a reader weigh a difficult moral and political judgment using distinct, inspectable interpretations of the same record. The user decides whether Jon Snow was justified in killing Daenerys Targaryen. The project tests both the working panel and the engineering record used to produce it.

The [course program](https://theagentic.work/program), [submission rules](https://theagentic.work/projects), [Session 4 deck](https://theagentic.work/files/19), and [official case pack](https://theagentic.work/files/18) govern the project. Relevant examples include [interface design](https://theagentic.work/study/8) and [agent economics](https://theagentic.work/study/9).

## Acceptance criteria

| ID | Requirement and acceptance check |
| --- | --- |
| T1 | A user submits a structured charge sheet. The fixed assignment case TRB-JS-001 opens with the official record, question, agreed facts, and open questions. The user can preview and submit it. Invalid or altered case payloads are rejected by the server. |
| T2 | Four separately prompted advocates run on the same case with their official roles and constraints. Jon Snow and Tyrion Lannister defend. Daenerys Targaryen and Grey Worm prosecute. Each returns a one-sentence position, exactly three cited factual points, the strongest opposing point and a response, a material doubt, and a closing of at most 120 words. |
| T3 | Three separate judges run only after all advocates pass validation. Each gets the same charge sheet, all four validated arguments, and only its own profile. Duty and Right uses Kant, Harm and Liberty uses Mill, and Power and Responsibility uses Arendt. Each returns JUSTIFIED or NOT JUSTIFIED in its verdict field, a main principle, at least two cited reasons, the strongest objection and a response, and the assumption whose reversal could flip the ruling. |
| T4 | Ground arguments in the official facts with stable IDs. Use the HBO series through S8E6 as the source boundary, judge only from what Jon could reasonably know then, and label predictions and hypothetical alternatives. No outside evidence or modern criminal law. Only use the supplied fact catalog for cited claims in this implementation. After the core workflow passes verification, the map links each cited point and reason to the record; a reader can inspect the cited facts. Citation matching alone cannot establish entailment. |
| T5 | Show the three verdicts and reasons independently side by side at wide widths and in reading order on narrow widths. The protocol contains no summary judgment, recommendation, tally, or majority. A run with any failed provider call, refusal, timeout, or invalid role output produces an explicit failure with no panel verdicts. |
| T6 | Validate input and provider output locally. Assert field types, counts, required fields, citation membership, and length limits. Treat evidence and model output as data, give models no tools, keep role calls stateless, and render text safely. Check independence with an injected provider that captures all seven requests. |
| T7 | Capture requested and reported model, elapsed time, prompt and completion tokens, estimated USD cost, and status for each attempted call. Show run duration, totals and per-call rows. Unknown usage must remain unknown, with partial totals identified. Budget is separate from the verdicts. Schedule seven isolated roles and allow one shared retry for a transient failure. Bound prompt and completion size, wall-clock duration, routing prices and the configurable estimated run budget. |
| T8 | A public GitHub repository has the six initial docs, reproducible local run instructions, tests, and a linked audit trail. The app is deployed publicly and the README records the deployment URL and how to exercise the live workflow. |
| T9 | Persist each run in server-side storage with a generated ID, timestamps, status, validated protocol or failure, and usage metadata. Keep credentials, raw provider errors and request headers out of records. Missing required configuration yields a clear unavailable state. |

Checkpoint due 22 Dec 2026 at 12:00 IST. The signed-in Projects page lists the final deadline as 29 Dec 2026 at 23:55 IST. This supersedes the date in the original Session 4 deck. The portal already marked the checkpoint passed during source review. Preserve actual commit dates. The general reviewer asks for commits on at least five days over at least two weeks. The recorded project history spans fewer days, so this check may fail.

## Scope boundaries

Single official case. No account system, arbitrary uploads, arbitrary user data, legal judgments, verdict aggregation, or autonomous actions. Read the instructor’s OpenRouter key and model IDs only from server-side configuration. Mock only when explicitly selected in tests, and identify all mock data as such. Fixture-based verification is separate from production deliberation.

## Final courtroom integration

- T10. V1 uses one configured model for all seven isolated calls. V2 requires seven distinct configured model IDs and verifies reported model identities before sealing a panel. Both modes reuse the exact charge sheet, prompts, role schemas, evidence constraints and stage order.
- T11. The application presents a continuous scroll from charge sheet to hearing setup, independent rulings and advocate briefs. The hero restores the project’s original opening doors. The scrollable layout uses the project’s original courtroom and character artwork. Role progress reflects real server events. Partial hearings show validated advocate arguments and usage only. A failed or unsaved hearing yields no panel verdicts.
- T12. Limit live hearings with an atomic server-side daily quota, bounded request sizes and per-attempt time and token limits, fixed OpenRouter price ceilings, a configurable run budget, and at most one shared transient retry. Model access credentials stay server-side.
- T13. A recorded replay loads a genuinely completed live record from server storage without invoking OpenRouter. Mock results, failed runs and pre-upgrade records with no verified provenance are excluded. The UI identifies recordings and their mode and date.
- T14. A visitor can start either version with one click and no access code. Show live progress in the hearing section, retain server spending limits and offer free access to genuine recordings.
