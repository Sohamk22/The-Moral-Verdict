# Project context

Tribunal AI implements the course's TRB-JS-001 panel. [SPEC.md](SPEC.md) defines the acceptance criteria and [DESIGN.md](DESIGN.md) records architecture and UX. [AGENTS.md](AGENTS.md) governs agent runs. [AUDIT.md](AUDIT.md) records actual decisions and verification.

Invariant: four independent advocate calls precede three independent judge calls. Judges never see each other's rulings. The app shows each ruling separately, maps reasons to official facts and makes failures explicit. Keep the record and role intentions faithful to the official case pack.

Runtime credentials stay server-side. Apply bounded requests and record runs durably. Only explicit test configuration may use a mocked provider.

V1 and V2 share the engine and canonical record. Provider routing selects model IDs only. Prototype character art and stage choreography are independent from live progress and stored hearing data.
