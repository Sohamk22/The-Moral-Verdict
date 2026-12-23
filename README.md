# Tribunal AI

Tribunal AI gives four advocates the same case record and asks three judges to rule independently. It presents their reasons and supporting evidence so the reader can decide whether Jon Snow was justified in case TRB-JS-001.

## Run locally

Use Node.js 24.

```sh
npm ci
npm test
npm start
```

Open [Tribunal AI locally](http://127.0.0.1:3000). Review the official charge sheet and submit it. The three rulings appear independently, with separate advocate arguments, evidence links and a run budget.

Set `OPENROUTER_API_KEY` in the server environment to run the live panel. With the key absent, the UI shows that the server is unavailable. The automated tests use injected mock responses and make no live calls. The default model is `openai/gpt-4.1-mini` for both stages. Set `ADVOCATE_MODEL` and `JUDGE_MODEL` to override it with structured-output-compatible OpenRouter model IDs.

Run records are stored as private JSON files in `.runs/` by default. Set `TRIBUNAL_RUN_DIR` to change the directory. Keep credentials and run records outside Git.

## Prepare Vercel

Import the [submission repository](https://github.com/Sohamk22/The-Moral-Verdict) in Vercel and use Node.js 24. The included configuration serves `public/` and the Node function at `/api/run` with a 120-second platform limit.

1. Connect a private Vercel Blob store and expose its server-side `BLOB_READ_WRITE_TOKEN`.
2. Set the instructor’s `OPENROUTER_API_KEY` as a server environment variable.
3. Set a private `TRIBUNAL_RUN_TOKEN`. Enter this application access code in the deployed UI to authorize a run. It is separate from the OpenRouter credential.
4. Deploy and verify a full live run and its persistent record before submitting the repository and application URLs.

The local mock workflow has been verified. A live OpenRouter run and deployed Blob storage require the deployment configuration above. GitHub push authorization is pending.

## Engineering record

- [Specification and acceptance criteria](SPEC.md)
- [Architecture and interface design](DESIGN.md)
- [Course context](CLAUDE.md)
- [OpenCode instructions](AGENTS.md)
- [Engineering audit](AUDIT.md)
