# The Moral Verdict

An interactive Tribunal for TRB-JS-001, the course's official Jon Snow case. Four advocates prepare independent briefs and three judges hear all four briefs. Each judge rules independently through the Kant, Mill or Arendt framework. The three verdict scrolls remain separate.

[Start a live hearing](https://the-moral-verdict.vercel.app/#hearing) or read a verified recording without using credits. Both recordings contain four independent briefs and three separate rulings.

- [Version 1 recording · one model](https://the-moral-verdict.vercel.app/?mode=single&replay=5e62d6c4-f5ef-4f80-a969-1e4a7e26ffa0#hearing)
- [Version 2 recording · seven distinct models](https://the-moral-verdict.vercel.app/?mode=multi&replay=9149cc5c-df26-47d6-b19d-fcaa139e582e#hearing)

## Run locally

Use Node.js 24.

~~~sh
npm ci
npm run build
npm test
~~~

Copy `.env.example` to `.env.local` and set any secrets privately. Start with `npm start` and open [the courtroom](http://127.0.0.1:3000). Neither the browser nor Git receives the OpenRouter key. Automated tests use injected mock transports without paid calls.

- **Version 1** uses one configured OpenRouter model for all seven roles.
- **Version 2** uses seven distinct models in the order shown in `.env.example`.
- **Recorded hearing** opens the latest completed live run for the selected version. The verdict screen also links to that specific run. Recordings can be read without OpenRouter credits and are labelled with their mode and date. Complete one live run per version to seed both replays.

Open the courtroom doors or skip directly to the hearing. Read the charge sheet, select a version, and convene the hearing. Follow the participants as they prepare briefs and seal rulings. Scroll to the rulings or the arguments. Validated briefs appear as they arrive and the three separate verdicts appear once the complete protocol is saved. Evidence links open the relevant official facts. Optional run usage shows the reported tokens and cost.

## Vercel

Production courtroom: [the-moral-verdict.vercel.app](https://the-moral-verdict.vercel.app).

Use the included Vercel configuration and Node.js 24. Vercel runs `npm run build`, publishes the courtroom assets and serves the hearing and replay API at `/api/run`.

1. Connect **private Vercel Blob storage** via OIDC. Vercel sets `BLOB_STORE_ID` and supplies the runtime identity.
2. Set `OPENROUTER_API_KEY` as a server environment variable using the instructor's key. Redeploy after saving. Anyone can start the official hearing within the shared daily limit.
3. Leave the documented model defaults or set `TRIBUNAL_SINGLE_MODEL` and `TRIBUNAL_MODELS`. The seven-model list must contain seven distinct schema-compatible OpenRouter IDs.
4. Run one hearing for each mode, then verify both replays. Submit the public repository URL and the verified deployment URL.

Defaults allow eight hearing starts per UTC day, 1,200 completion tokens and 24 KiB of request data per attempt, a 90-second model deadline, seven calls and at most one shared retry for a transient failure. Routing limits are $0.50 per million input tokens and $2.00 per million output tokens. The local estimated run budget defaults to $0.13 and reserves an allowance when usage is unknown. Actual billing is reported separately. Set a spending limit on the instructor's OpenRouter key separately. Local recordings use `.runs/` unless `TRIBUNAL_RUN_DIR` is set.

## Engineering record

- [Specification](SPEC.md)
- [Design](DESIGN.md)
- [Course context](CLAUDE.md)
- [OpenCode instructions](AGENTS.md)
- [Audit](AUDIT.md)


## Submission checklist

| Deliverable | Verification |
| --- | --- |
| Official case and all seven role profiles | Shared [case](public/case.mjs), [profiles](src/profiles.mjs) and [acceptance criteria](SPEC.md) cover all required fields, evidence IDs and role boundaries. |
| Independent panels in both model configurations | Automated tests capture the same prompts and charge sheet for V1 and V2. Judges see the four validated briefs and no peer rulings. |
| Courtroom protocol and explicit failures | Browser checks exercise both modes using labelled mocks. Verdicts are withheld unless every ruling is valid and the completed result is saved. |
| Source, context and verification history | The root context files, specification, design, genuine incremental commits and linked [audit](AUDIT.md) are included. |
| Public deployment and live replay | Verified both live modes and both linked production recordings. See AUDIT.md for run identifiers and costs. |
| Course portal | Submit the public GitHub link and production URL on [Projects](https://theagentic.work/projects). The current deadline is 29 December 2026 at 23:55 IST. |
