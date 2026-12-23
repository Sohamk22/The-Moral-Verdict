# Tribunal AI

Tribunal AI gives four advocates the same case record and asks three judges to rule independently. It presents their reasons and supporting evidence so the reader can decide whether Jon Snow was justified in case TRB-JS-001.

## Saved project status

Development resumed from commit `2882e2c`. This checkout contains the specifications, audit, official case and role data, and deployment configuration. Earlier runtime drafts were excluded after review. The app is not runnable, published, or deployed. See the audit for the checks performed and why the drafts were excluded.

## Server configuration

The runtime expects `OPENROUTER_API_KEY` as a server environment variable. `ADVOCATE_MODEL` and `JUDGE_MODEL` can override the configured model defaults. Vercel requires a private Blob store with `BLOB_READ_WRITE_TOKEN` and an application `TRIBUNAL_RUN_TOKEN` for access to paid inference. Local records use `.runs/` or the directory set by `TRIBUNAL_RUN_DIR`. Keep all values out of Git.

Tests use injected mock responses. The production route requires credentials and provides an explicit unavailable response when configuration is missing.

## Engineering record

- [Specification and acceptance criteria](SPEC.md)
- [Architecture and interface design](DESIGN.md)
- [Course context](CLAUDE.md)
- [OpenCode instructions](AGENTS.md)
- [Engineering audit](AUDIT.md)
