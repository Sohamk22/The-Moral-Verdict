# The Moral Verdict

An interactive Tribunal for TRB-JS-001, the course's official Jon Snow case. Four advocates prepare independent briefs and three judges hear all four briefs. Each judge rules independently through the Kant, Mill or Arendt framework. The three verdict scrolls remain separate.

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

In the courtroom, enter your separate live-run access code if the server requires one, then strike the gavel. The hearing shows each validated advocate as they become ready. Visit the bench to open the verdicts once all three have been saved. The evidence tome links arguments and rulings to the official fact IDs. Telemetry shows actual provider token and USD fields where available.

## Vercel

Use the included Vercel configuration and Node.js 24. Vercel runs `npm run build`, publishes the courtroom assets and serves the hearing and replay API at `/api/run`.

1. Connect **private Vercel Blob storage** and expose `BLOB_READ_WRITE_TOKEN` to the deployment.
2. Set `OPENROUTER_API_KEY` as a server environment variable using the instructor's key. Set a separate private `TRIBUNAL_RUN_TOKEN` and use that code in the live courtroom. Configure both in the Vercel dashboard and redeploy after saving the settings.
3. Leave the documented model defaults or set `TRIBUNAL_SINGLE_MODEL` and `TRIBUNAL_MODELS`. The seven-model list must contain seven distinct schema-compatible OpenRouter IDs.
4. Run one hearing for each mode, then verify both replays. Submit the public repository URL and the verified deployment URL.

Defaults allow eight hearing starts per UTC day, 1,200 completion tokens and 24 KiB of request data per attempt, a 90-second model deadline, seven calls and at most one shared retry for a transient failure. Routing limits are $0.50 per million input tokens and $2.00 per million output tokens. The local estimated run budget defaults to $0.13 and reserves an allowance when usage is unknown. Actual billing is reported separately. Set a spending limit on the instructor's OpenRouter key separately. Local recordings use `.runs/` unless `TRIBUNAL_RUN_DIR` is set.

## Engineering record

- [Specification](SPEC.md)
- [Design](DESIGN.md)
- [Course context](CLAUDE.md)
- [OpenCode instructions](AGENTS.md)
- [Audit](AUDIT.md)
