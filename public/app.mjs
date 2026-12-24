import { CASE } from "./case.mjs";
import { streamHearing } from "./hearing-stream.mjs";

    // =========================================================================
    // 1. ASSET PATHS (Inlined automatically to base64 in Canvas build step)
    // =========================================================================
    const ASSETS = {
      hall: "/courtroom/hall.jpg",
      doorLeft: "/courtroom/doorLeft.jpg",
      doorRight: "/courtroom/doorRight.jpg",
      jon: "/courtroom/jon.webp",
      tyrion: "/courtroom/tyrion.webp",
      daenerys: "/courtroom/daenerys.webp",
      greyworm: "/courtroom/greyworm.webp",
      kant: "/courtroom/kant.webp",
      mill: "/courtroom/mill.webp",
      arendt: "/courtroom/arendt.webp",
    };

    // =========================================================================
    // 2. Official case and courtroom character presentation
    // =========================================================================
    const MODEL_CONFIGS = {
      single: { label: "Version 1 · Single Model", short: "1 LLM · 7 Isolated Roles" },
      multi: { label: "Version 2 · Seven Models", short: "7 Distinct LLMs" },
    };
    const OFFICIAL_FACTS = CASE.facts.map(fact => ({
      id: fact.id, category: fact.title, statement: fact.title, context: fact.text
    }));
    const ADVOCATES = [
      {
        id: "jon",
        name: "Jon Snow",
        side: "defence",
        role: "Defence · The Accused",
        archetype: "Reluctant Protector",
        img: ASSETS.jon,
      },
      {
        id: "tyrion",
        name: "Tyrion Lannister",
        side: "defence",
        role: "Defence · Political Strategist",
        archetype: "Former Hand of the Queen",
        img: ASSETS.tyrion,
      },
      {
        id: "daenerys",
        name: "Daenerys Targaryen",
        side: "prosecution",
        role: "Prosecution · The Sovereign",
        archetype: "Commanding Queen",
        img: ASSETS.daenerys,
      },
      {
        id: "greyworm",
        name: "Grey Worm",
        side: "prosecution",
        role: "Prosecution · Unsullied Commander",
        archetype: "Disciplined Soldier",
        img: ASSETS.greyworm,
      },
    ];
    const JUDGES = [
      {
        id: "kant",
        name: "Duty & Right",
        inspiration: "Deontological Lens · inspired by Immanuel Kant",
        accent: "gold",
        img: ASSETS.kant,
      },
      {
        id: "mill",
        name: "Harm & Liberty",
        inspiration: "Harm-Principle Lens · inspired by John Stuart Mill",
        accent: "emerald",
        img: ASSETS.mill,
      },
      {
        id: "arendt",
        name: "Power & Responsibility",
        inspiration: "Civic Action Lens · inspired by Hannah Arendt",
        accent: "burgundy",
        img: ASSETS.arendt,
      },
    ];

    const SCENES = [
      { id: "entrance", label: "Entrance" },
      { id: "courtroom", label: "Courtroom" },
      { id: "hearing", label: "Hearing" },
      { id: "evidence", label: "Evidence" },
      { id: "deliberation", label: "Deliberation" },
      { id: "verdict", label: "Verdict" },
    ];

    // =========================================================================
    // 3. APPLICATION STATE
    // =========================================================================
    const state = {
      scene: "entrance", // entrance | courtroom | hearing | evidence | deliberation | verdict
      mode: "single",
      active: false,
      protocol: null,
      recordedAt: null,
      mock: false,
      message: "",
      accessCode: "",
      models: {},
      usage: {},
      attempts: [],
      budget: null,
      scrollOpen: true,
      showChargeInsideScroll: false,
      activeSpeakerId: null,
      selectedFactId: CASE.facts[0].id,
      evidenceSource: null,
      evidenceFilter: "all",
      advocateStatus: { jon: "idle", tyrion: "idle", daenerys: "idle", greyworm: "idle" },
      judgeStatus: { kant: "idle", mill: "idle", arendt: "idle" },
      judgeStep: { kant: "Awaiting hearing", mill: "Awaiting hearing", arendt: "Awaiting hearing" },
      unsealed: { kant: false, mill: false, arendt: false },
      expandedVerdict: { kant: false, mill: false, arendt: false },
      reducedMotion: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      muted: true,
    };


    // =========================================================================
    // 4. WEB AUDIO ENGINE (Ambient Hall, Doors, Gavel, Parchment, Seal)
    // =========================================================================
    const AudioFX = (() => {
      let ctx = null;
      let ambientGain = null;
      let initialized = false;

      function ensureCtx() {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      }

      function startAmbient() {
        const c = ensureCtx();
        if (!c || initialized) {
          if (ambientGain && c) ambientGain.gain.setTargetAtTime(0.055, c.currentTime, 0.5);
          return;
        }
        initialized = true;
        ambientGain = c.createGain();
        ambientGain.gain.value = 0.001;
        ambientGain.connect(c.destination);

        // Warm Great Hall fifth drone
        [73.42, 110.0, 146.83].forEach((freq, idx) => {
          const osc = c.createOscillator();
          const f = c.createBiquadFilter();
          const g = c.createGain();
          osc.type = idx === 1 ? "triangle" : "sine";
          osc.frequency.value = freq;
          f.type = "lowpass";
          f.frequency.value = 260;
          g.gain.value = idx === 0 ? 0.36 : 0.16;
          osc.connect(f);
          f.connect(g);
          g.connect(ambientGain);
          osc.start();
        });
        ambientGain.gain.setTargetAtTime(0.055, c.currentTime, 1.2);
      }

      function stopAmbient() {
        if (ambientGain && ctx) {
          ambientGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
        }
      }

      function playNoiseBurst(dur, freq, q = 1.2, vol = 0.14) {
        if (state.muted) return;
        const c = ensureCtx();
        if (!c) return;
        const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = c.createBufferSource();
        src.buffer = buf;
        const filter = c.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = freq;
        filter.Q.value = q;
        const g = c.createGain();
        g.gain.setValueAtTime(0.001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(vol, c.currentTime + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(c.destination);
        src.start();
      }

      return {
        toggle() {
          state.muted = !state.muted;
          if (!state.muted) startAmbient();
          else stopAmbient();
          document.getElementById("audio-icon").textContent = state.muted ? "🔇" : "🔊";
          document.getElementById("audio-label").textContent = state.muted ? "Muted" : "Sound On";
        },
        doorOpen() {
          if (state.muted) return;
          const c = ensureCtx();
          if (!c) return;
          playNoiseBurst(1.6, 110, 0.9, 0.22);
          // Warm harmonic swell as golden light spills through
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(146.83, c.currentTime);
          osc.frequency.exponentialRampToValueAtTime(220, c.currentTime + 1.4);
          g.gain.setValueAtTime(0.001, c.currentTime);
          g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.5);
          g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.8);
          osc.connect(g);
          g.connect(c.destination);
          osc.start();
          osc.stop(c.currentTime + 1.85);
        },
        gavel() {
          if (state.muted) return;
          const c = ensureCtx();
          if (!c) return;
          const strike = (offset) => {
            const t = c.currentTime + offset;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(190, t);
            osc.frequency.exponentialRampToValueAtTime(52, t + 0.14);
            g.gain.setValueAtTime(0.32, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
            osc.connect(g);
            g.connect(c.destination);
            osc.start(t);
            osc.stop(t + 0.28);
            setTimeout(() => playNoiseBurst(0.11, 920, 1.8, 0.18), offset * 1000);
          };
          strike(0);
          strike(0.34);
        },
        parchment() { playNoiseBurst(0.36, 1800, 1.1, 0.08); },
        sealBreak() {
          if (state.muted) return;
          playNoiseBurst(0.16, 1100, 2.2, 0.14);
          const c = ensureCtx();
          if (!c) return;
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(523.25, c.currentTime);
          g.gain.setValueAtTime(0.08, c.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.1);
          osc.connect(g);
          g.connect(c.destination);
          osc.start();
          osc.stop(c.currentTime + 1.15);
        },
      };
    })();

    // =========================================================================
    // 5. CANVAS2D FLOATING CANDLES & GOLDEN DUST MOTES
    // =========================================================================
    function initAtmosphereCanvas() {
      const canvas = document.getElementById("fx-canvas");
      const ctx = canvas.getContext("2d");
      let w = 0, h = 0, raf = null;

      function resize() {
        w = canvas.width = window.innerWidth * (window.devicePixelRatio > 1.5 ? 1.25 : 1);
        h = canvas.height = window.innerHeight * (window.devicePixelRatio > 1.5 ? 1.25 : 1);
      }
      window.addEventListener("resize", resize);
      resize();

      const candles = Array.from({ length: 22 }, (_, i) => ({
        x: 0.08 + ((i * 0.041 + Math.random() * 0.02) % 0.84),
        y: 0.07 + Math.random() * 0.25,
        len: 16 + Math.random() * 20,
        phase: Math.random() * Math.PI * 2,
        speed: 0.45 + Math.random() * 0.45,
        amp: 4 + Math.random() * 6,
      }));

      const motes = Array.from({ length: 58 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 0.8 + Math.random() * 2.1,
        vy: -0.00018 - Math.random() * 0.00028,
        vx: (Math.random() - 0.5) * 0.00015,
        a: 0.18 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      }));

      let t = 0;
      function draw() {
        ctx.clearRect(0, 0, w, h);
        const animate = !state.reducedMotion && !document.body.classList.contains("reduced-motion");
        if (animate) t += 0.016;

        // Draw floating enchanted candles
        for (const c of candles) {
          const cx = c.x * w;
          const cy = c.y * h + Math.sin(t * c.speed + c.phase) * c.amp;
          const flicker = 0.85 + Math.sin(t * 7.2 + c.phase) * 0.15;

          // Warm aura halo
          const grad = ctx.createRadialGradient(cx, cy - c.len * 0.55, 1, cx, cy - c.len * 0.55, c.len * 1.45);
          grad.addColorStop(0, `rgba(255, 224, 140, ${0.42 * flicker})`);
          grad.addColorStop(0.45, `rgba(235, 175, 75, ${0.12 * flicker})`);
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy - c.len * 0.55, c.len * 1.45, 0, Math.PI * 2);
          ctx.fill();

          // Candle wax body
          ctx.fillStyle = "rgba(244, 232, 200, 0.72)";
          ctx.fillRect(cx - 2.2, cy - c.len * 0.4, 4.4, c.len);

          // Flame teardrop
          ctx.fillStyle = "#ffe596";
          ctx.beginPath();
          ctx.ellipse(cx, cy - c.len * 0.52, 2.3 * flicker, 5.2 * flicker, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw golden dust motes
        for (const m of motes) {
          if (animate) {
            m.y += m.vy;
            m.x += m.vx + Math.sin(t + m.phase) * 0.00005;
            if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
            if (m.x < -0.02) m.x = 1.02;
            if (m.x > 1.02) m.x = -0.02;
          }
          const alpha = m.a * (0.65 + 0.35 * Math.sin(t * 2 + m.phase));
          ctx.fillStyle = `rgba(242, 210, 138, ${alpha})`;
          ctx.beginPath();
          ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        raf = requestAnimationFrame(draw);
      }
      draw();
      return () => cancelAnimationFrame(raf);
    }

    // Subtle 2.5D Mouse Parallax in Great Hall
    function initParallax() {
      const hallBg = document.getElementById("hall-bg");
      window.addEventListener("mousemove", (e) => {
        if (state.reducedMotion || state.scene === "entrance") return;
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        hallBg.style.transform = `translate3d(${(-nx * 10).toFixed(1)}px, ${(-ny * 6).toFixed(1)}px, 0) scale(1.03)`;
      });
    }

    // =========================================================================
    // 6. SCENE SETUP, ACTORS & CAMERA CONTROL
    // =========================================================================
    function applyAssets() {
      document.getElementById("hall-bg").style.backgroundImage = `url('${ASSETS.hall}')`;
      document.getElementById("door-left").style.backgroundImage = `url('${ASSETS.doorLeft}')`;
      document.getElementById("door-right").style.backgroundImage = `url('${ASSETS.doorRight}')`;
    }

    function renderActors() {
      const layer = document.getElementById("actors-layer");
      const all = [
        ...JUDGES.map((j) => ({ ...j, isJudge: true })),
        ...ADVOCATES.map((a) => ({ ...a, isJudge: false })),
      ];

      layer.innerHTML = all
        .map((p) => {
          const status = p.isJudge ? state.judgeStatus[p.id] : state.advocateStatus[p.id];
          const isSpeaking = state.scene === "hearing" && state.activeSpeakerId === p.id;
          const isDimmed =
            (state.scene === "hearing" && state.activeSpeakerId && state.activeSpeakerId !== p.id) ||
            (state.scene === "deliberation" && !p.isJudge);
          const showTag = state.scene === "courtroom" || state.scene === "deliberation" || isSpeaking || status === "processing";

          const cls = [
            "actor",
            p.isJudge ? "judge" : "advocate",
            isSpeaking ? "speaking" : "",
            isDimmed ? "dimmed" : "",
            status === "processing" ? "processing" : "",
            status === "failed" ? "failed" : "",
            showTag ? "show-tag" : "",
          ].filter(Boolean).join(" ");

          return `
            <button id="actor-${p.id}" type="button" class="${cls}" data-id="${p.id}" data-type="${p.isJudge ? 'judge' : 'advocate'}" aria-label="${p.name}">
              <img src="${p.img}" alt="${p.name}" draggable="false" />
              <span class="actor-tag">
                <span class="status-dot ${status}"></span>${p.name}
              </span>
            </button>
          `;
        })
        .join("");

      layer.querySelectorAll(".actor").forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.dataset.id;
          const type = el.dataset.type;
          onActorClick(type, id);
        });
      });
    }

    function updateCamera() {
      const rig = document.getElementById("camera-rig");
      rig.className = "";
      if (state.scene === "entrance") rig.classList.add("cam-outside");
      else if (state.scene === "courtroom") rig.classList.add("cam-hall");
      else if (state.scene === "hearing") {
        if (state.activeSpeakerId) rig.classList.add(`cam-${state.activeSpeakerId}`);
        else rig.classList.add("cam-hall");
      } else if (state.scene === "evidence") rig.classList.add("cam-table");
      else if (state.scene === "deliberation") {
        rig.classList.add("cam-deliberation", "deliberation-active");
      } else if (state.scene === "verdict") rig.classList.add("cam-verdict");

      const tableBtn = document.getElementById("evidence-hotspot");
      tableBtn.style.opacity = state.scene === "courtroom" || state.scene === "hearing" ? "1" : "0";
      tableBtn.style.pointerEvents = state.scene === "courtroom" || state.scene === "hearing" ? "auto" : "none";
    }

    function renderSceneNav() {
      const nav = document.getElementById("scene-nav");
      nav.innerHTML = SCENES.map((s) => {
        const active = state.scene === s.id;
        return `
          <button type="button" data-scene="${s.id}" class="px-2.5 py-1 rounded-full text-[11px] transition-all cursor-pointer ${
            active
              ? "bg-[#c8a258]/25 text-[#f6ebd3] border border-[#c8a258]/60 font-medium"
              : "text-[#a99b84] hover:text-[#f5ebd8] border border-transparent"
          }">${s.label}</button>
        `;
      }).join("");
      nav.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => goToScene(b.dataset.scene));
      });
    }

    // =========================================================================
    // 7. SIMULATIONS (Advocacy & Judicial Deliberation — State Driven)
    // =========================================================================
    function triggerGavel() {
      AudioFX.gavel();
      const overlay = document.getElementById("gavel-overlay");
      overlay.classList.remove("striking");
      void overlay.offsetWidth;
      overlay.classList.add("striking");
      setTimeout(() => overlay.classList.remove("striking"), 950);
    }

    const actorId = id => ({ "grey-worm": "greyworm", duty: "kant", harm: "mill", power: "arendt" })[id] ?? id;
    const escapeText = text => String(text ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
    const claims = entries => entries.map((entry, index) => ({
      title: `Point ${index + 1}`, facts: entry.factIds,
      kind: /\b(hypothetical|prediction|counterfactual)\b/i.test(entry.text) ? "prediction" : "interpretation",
      body: escapeText(entry.text)
    }));

    function setBrief(brief) {
      const actor = ADVOCATES.find(adv => adv.id === actorId(brief.id));
      if (!actor) return;
      Object.assign(actor, {
        arguments: claims(brief.points), position: escapeText(brief.position),
        summaryLine: escapeText(brief.position), opposingArgument: {
          objection: escapeText(brief.objection), response: escapeText(brief.response)
        },
        materialDoubt: escapeText(brief.doubt), closingStatement: escapeText(brief.closing)
      });
    }

    function setRuling(ruling) {
      const actor = JUDGES.find(judge => judge.id === actorId(ruling.id));
      if (!actor) return;
      Object.assign(actor, {
        verdict: escapeText(ruling.verdict), principle: escapeText(ruling.principle),
        reasons: claims(ruling.reasons), strongestObjection: {
          objection: escapeText(ruling.objection), response: escapeText(ruling.response)
        }, reversalAssumption: escapeText(ruling.doubt)
      });
    }

    const modelLabel = id => escapeText(state.usage[id]?.model ?? state.models[id] ?? "Model pending");

    function refreshNotice() {
      const notice = document.getElementById("hearing-notice");
      const source = state.recordedAt ? `Recorded hearing · ${new Date(state.recordedAt).toLocaleString()} · ${MODEL_CONFIGS[state.mode].label}` : "";
      notice.textContent = [state.mock ? "Local mock demo" : source, state.message].filter(Boolean).join(" · ");
      notice.hidden = !notice.textContent || state.scene === "entrance";
    }

    function redraw() {
      refreshNotice();
      renderActors();
      updateCamera();
      renderSceneUI();
      if (!document.getElementById("telemetry-drawer").classList.contains("hidden")) renderTelemetryDrawer();
    }

    function clearHearing() {
      for (const actor of ADVOCATES) delete actor.arguments;
      state.activeSpeakerId = null;
      state.protocol = null;
      state.recordedAt = null;
      state.mock = false;
      state.usage = {};
      state.models = {};
      state.attempts = [];
      state.budget = null;
      for (const id of Object.keys(state.advocateStatus)) state.advocateStatus[id] = "idle";
      for (const id of Object.keys(state.judgeStatus)) {
        state.judgeStatus[id] = "idle";
        state.judgeStep[id] = "Awaiting validated briefs";
        state.unsealed[id] = false;
        state.expandedVerdict[id] = false;
      }
    }

    function setMode(mode) {
      if (!state.active && mode !== state.mode) {
        clearHearing();
        state.mode = mode;
        state.message = "";
        refreshNotice();
      }
    }

    const failureMessages = {
      configuration: "Live hearing unavailable. Ask the operator to configure the server.",
      access: "Enter the correct run access code on the case scroll.",
      credits: "OpenRouter credits are unavailable. A completed recording can still be played.",
      credentials: "OpenRouter did not accept the server credential.",
      daily_limit: "The live hearing limit has been reached for today. Recordings remain available.",
      rate_limit: "OpenRouter is limiting requests. A completed recording can still be played.",
      budget: "The hearing reached its cost or token limit.",
      timeout: "The hearing reached its time limit.",
      storage: "The hearing record could not be saved.",
      models: "The provider did not return the required number of distinct models.",
      no_replay: "No completed recording is available for this version yet."
    };

    function markComplete(result) {
      state.protocol = result;
      state.mock = result.source === "mock";
      for (const brief of result.advocates) {
        setBrief(brief);
        state.advocateStatus[actorId(brief.id)] = "complete";
      }
      for (const ruling of result.judges) {
        setRuling(ruling);
        const id = actorId(ruling.id);
        state.judgeStatus[id] = "complete";
        state.judgeStep[id] = "Independent ruling sealed";
      }
      for (const usage of result.budget?.calls ?? []) state.usage[actorId(usage.id)] = usage;
      state.attempts = result.budget?.attempts ?? [];
      state.budget = result.budget;
    }

    function applyEvent(event) {
      const id = actorId(event.roleId);
      if (event.type === "start") {
        state.mock = event.source === "mock";
        state.models = Object.fromEntries(Object.entries(event.models).map(([role, model]) => [actorId(role), model]));
      } else if (event.type === "stage") {
        state.message = event.stage === "judge" ? "Judges are reviewing the four validated briefs." : "Live hearing · Advocates are preparing independent briefs.";
      } else if (event.type === "role") {
        if (event.stage === "advocate") {
          state.advocateStatus[id] = event.status;
          if (event.brief) {
            setBrief(event.brief);
            if (!state.activeSpeakerId && state.scene === "hearing") state.activeSpeakerId = id;
          }
        } else {
          state.judgeStatus[id] = event.status;
          state.judgeStep[id] = ({ processing: "Reviewing record and briefs", complete: "Independent ruling sealed", failed: "Ruling unavailable" })[event.status];
        }
        if (event.usage) state.usage[id] = event.usage;
      } else if (event.type === "attempt") {
        state.attempts.push(event.attempt);
      }
      redraw();
    }

    function markFailure(result) {
      if (result.budget) state.budget = result.budget;
      const issues = result.budget?.calls?.map(call => call.issue) ?? [];
      const reason = ["credits", "credentials", "budget", "rate_limit", "timeout"].find(issue => issues.includes(issue));
      state.message = (failureMessages[result.stage] ?? failureMessages[reason] ?? "The hearing ended without a complete panel.")
        + (result.id ? " Partial progress is available when a brief was validated." : "");
      for (const group of [state.advocateStatus, state.judgeStatus]) {
        for (const id of Object.keys(group)) {
          if (group[id] === "processing") {
            group[id] = "failed";
            if (id in state.judgeStep) state.judgeStep[id] = "Ruling unavailable";
          }
        }
      }
    }

    async function beginLive() {
      if (state.active) return;
      clearHearing();
      state.active = true;
      state.message = "Opening the live hearing…";
      triggerGavel();
      goToScene("hearing");
      refreshNotice();
      try {
        const result = await streamHearing({ mode: state.mode, charge: CASE, token: state.accessCode, onEvent: applyEvent });
        if (result.ok) {
          markComplete(result);
          state.message = result.replayIndexUnavailable
            ? "The hearing was saved. The latest-recording link could not be updated."
            : "Hearing complete. The bench can now unseal the verdicts.";
          if (state.scene === "hearing" && !state.activeSpeakerId) state.activeSpeakerId = ADVOCATES[0].id;
        } else markFailure(result);
      } catch {
        markFailure({ stage: "connection" });
        state.message = "Connection interrupted. Check for a completed recording before starting another hearing.";
      } finally {
        state.active = false;
        redraw();
      }
    }

    async function beginReplay() {
      if (state.active) return;
      state.active = true;
      state.message = "Looking for a completed hearing…";
      refreshNotice();
      try {
        const query = new URLSearchParams({ mode: state.mode });
        const source = new URLSearchParams(location.search);
        if (source.get("mode") === state.mode && source.has("replay")) query.set("id", source.get("replay"));
        const response = await fetch(`/api/run?${query}`);
        const result = await response.json();
        if (!response.ok || !result.ok || !result.recordedAt) {
          state.message = failureMessages[result.stage] ?? failureMessages.no_replay;
          return;
        }
        clearHearing();
        markComplete(result);
        state.recordedAt = result.recordedAt;
        state.message = "Replaying saved arguments and rulings.";
        triggerGavel();
        goToScene("hearing");
      } catch {
        state.message = "The recording could not be loaded.";
      } finally {
        state.active = false;
        redraw();
      }
    }

    function onActorClick(type, id) {
      if (state.scene === "entrance") return;
      if (type === "advocate") {
        if (state.scene !== "hearing") {
          goToScene("hearing", false);
        }
        if (state.advocateStatus[id] === "complete") {
          state.activeSpeakerId = id;
          AudioFX.parchment();
          renderActors();
          updateCamera();
          renderSceneUI();

        }
      } else {
        if (state.scene === "courtroom" || state.scene === "hearing") {
          goToScene("deliberation");

        } else if (state.scene === "verdict") {
          state.unsealed[id] = true;
          AudioFX.sealBreak();
          renderSceneUI();
        }
      }
    }

    function goToScene(next) {
      if (next === "verdict" && !state.protocol) next = "deliberation";
      const prev = state.scene;
      state.scene = next;

      const entrance = document.getElementById("entrance-overlay");
      const hud = document.getElementById("hud-top");

      if (next === "entrance") {
        entrance.classList.remove("hidden-scene", "opening");
        hud.style.opacity = "0";
      } else {
        entrance.classList.add("hidden-scene");
        hud.style.opacity = "1";
      }

      if (next === "courtroom") {
        state.activeSpeakerId = null;
        if (prev === "entrance") state.scrollOpen = true;
      }

      if (next === "hearing" && !state.activeSpeakerId) {
        state.activeSpeakerId = ADVOCATES.find(a => state.advocateStatus[a.id] === "complete")?.id ?? null;
      }
      if (next === "evidence") AudioFX.parchment();
      if (next === "deliberation" || next === "verdict") state.activeSpeakerId = null;

      renderActors();
      updateCamera();
      renderSceneNav();
      renderSceneUI();
    }

    function renderSceneUI() {
      const root = document.getElementById("scene-ui-root");
      if (state.scene === "entrance") {
        root.innerHTML = "";
        return;
      }

      // SCENE 2 — UNROLLING CASE PARCHMENT SCROLL
      if (state.scene === "courtroom") {
        if (!state.scrollOpen) {
          root.innerHTML = `
            <div class="pointer-events-auto self-center mb-5 flex items-center gap-3">
              <button id="btn-unroll" type="button" class="px-5 py-2.5 rounded-full parchment font-display text-xs tracking-[0.16em] uppercase font-bold cursor-pointer hover:brightness-105 transition-all">
                Unroll Case Scroll
              </button>
              <button id="btn-quick-convene" type="button" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#a87e34] via-[#d9b468] to-[#a87e34] text-[#14100b] font-display text-xs tracking-[0.14em] uppercase font-bold cursor-pointer hover:brightness-110 shadow-xl">
                Convene Hearing
              </button>
            </div>
          `;
          document.getElementById("btn-unroll").addEventListener("click", () => {
            state.scrollOpen = true;
            AudioFX.parchment();
            renderSceneUI();
          });
          document.getElementById("btn-quick-convene").addEventListener("click", () => { state.scrollOpen = true; renderSceneUI(); });
          return;
        }

        root.innerHTML = `
          <div class="pointer-events-auto w-full max-w-2xl mx-auto px-3 sm:px-4 mb-4 sm:mb-6">
            <div class="parchment scroll-unroll rounded-xl overflow-hidden">
              <div class="h-1.5 bg-gradient-to-r from-[#6b4e1e] via-[#c8a258] to-[#6b4e1e]"></div>
              <div class="p-4 sm:p-5 space-y-3.5 max-h-[58vh] overflow-y-auto">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="text-[10px] uppercase tracking-[0.2em] text-[#7a5d2e] font-semibold">Case Scroll · Official Inquest</div>
                    <h2 class="font-serif text-xl sm:text-2xl font-bold text-[#1f1710] leading-tight">
                      ${escapeText(CASE.question)}
                    </h2>
                  </div>
                  <button id="btn-roll-scroll" type="button" class="text-xs px-2.5 py-1 rounded border border-[#b89b66] text-[#5e4a31] hover:bg-[#e5d5b5] cursor-pointer shrink-0">
                    Roll Up
                  </button>
                </div>

                <p class="text-xs sm:text-sm text-[#3c3024] leading-relaxed">
                  ${escapeText(CASE.id)} · ${escapeText(CASE.source)}
                </p>
                <dl class="text-xs space-y-1">
                  ${CASE.record.map(item => `<div><dt class="inline font-semibold">${escapeText(item.label)}:</dt> <dd class="inline">${escapeText(item.text)}</dd></div>`).join("")}
                </dl>
                <details class="text-xs">
                  <summary class="cursor-pointer font-semibold">Open questions</summary>
                  <ul class="space-y-1 mt-2">${CASE.openQuestions.map(q => `<li><strong>${escapeText(q.label)}:</strong> ${escapeText(q.text)}</li>`).join("")}</ul>
                </details>

                <!-- Tribunal Architecture Switch -->
                <div class="grid grid-cols-2 gap-2">
                  ${["single", "multi"].map((m) => `
                    <button type="button" data-mode="${m}" class="mode-btn text-left px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                      state.mode === m
                        ? "bg-[#241b12] text-[#f5ebd8] border-[#8f6f36]"
                        : "bg-[#faf3e5]/80 text-[#3c3024] border-[#cbb792] hover:border-[#8f6f36]"
                    }">
                      <div class="text-[11px] font-semibold">${MODEL_CONFIGS[m].label}</div>
                      <div class="text-[10px] opacity-75">${MODEL_CONFIGS[m].short}</div>
                    </button>
                  `).join("")}
                </div>

                <!-- Expandable Charge Sheet inside Scroll -->
                <button id="btn-toggle-charges" type="button" class="text-[11px] font-semibold uppercase tracking-wider text-[#6d4f22] hover:underline cursor-pointer bg-transparent border-0 p-0">
                  ${state.showChargeInsideScroll ? "▾ Hide Official Facts (F01–F08)" : "▸ Inspect Stipulated Facts (F01–F08)"}
                </button>
                ${state.showChargeInsideScroll ? `
                  <div class="grid sm:grid-cols-2 gap-1.5 pt-1">
                    ${OFFICIAL_FACTS.map((f) => `
                      <button type="button" data-jump-fact="${f.id}" class="text-left p-2 rounded bg-[#fbf5e8] border border-[#d6c5a3] hover:border-[#8f6f36] text-[11px] cursor-pointer">
                        <span class="font-mono font-bold text-[#7a5d2e]">${f.id}:</span> ${escapeText(f.context)}
                      </button>
                    `).join("")}
                  </div>
                ` : ""}

                <div class="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <label class="text-[11px] text-[#6d5d4b]">Live run access code
                    <input id="run-access" type="password" autocomplete="off" class="block mt-1 px-2 py-1 rounded border border-[#b89b66] bg-[#faf3e5] text-[#241b12]" />
                  </label>
                  <button id="btn-load-replay" type="button" class="px-3 py-2 rounded border border-[#b89b66] text-xs font-semibold cursor-pointer">${new URLSearchParams(location.search).get("mode") === state.mode && new URLSearchParams(location.search).has("replay") ? "Play linked recorded hearing" : "Play latest recorded hearing"}</button>
                  <button id="btn-convene" type="button" class="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#8c6726] via-[#c8a258] to-[#8c6726] text-[#14100b] font-display text-xs font-bold uppercase tracking-[0.14em] hover:brightness-110 shadow-lg cursor-pointer">
                    Strike Gavel &amp; Convene
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;

        document.getElementById("btn-roll-scroll").addEventListener("click", () => {
          state.scrollOpen = false;
          renderSceneUI();
        });
        document.getElementById("btn-toggle-charges").addEventListener("click", () => {
          state.showChargeInsideScroll = !state.showChargeInsideScroll;
          renderSceneUI();
        });
        root.querySelectorAll(".mode-btn").forEach((b) => {
          b.addEventListener("click", () => {
            setMode(b.dataset.mode);
            renderSceneUI();
          });
        });
        root.querySelectorAll("[data-jump-fact]").forEach((b) => {
          b.addEventListener("click", () => {
            state.selectedFactId = b.dataset.jumpFact;
            state.evidenceSource = "Case Scroll";
            goToScene("evidence");
          });
        });
        const access = document.getElementById("run-access");
        access.value = state.accessCode;
        access.addEventListener("input", () => { state.accessCode = access.value; });
        document.getElementById("btn-load-replay").addEventListener("click", beginReplay);
        document.getElementById("btn-convene").addEventListener("click", beginLive);
        return;
      }

      // SCENE 3 — THE HEARING (Narrative Game Dialogue Overlay)
      if (state.scene === "hearing") {
        const readyIds = ADVOCATES.filter((a) => state.advocateStatus[a.id] === "complete").map((a) => a.id);
        const allReady = readyIds.length === ADVOCATES.length;
        const speaker = ADVOCATES.find((a) => a.id === state.activeSpeakerId && state.advocateStatus[a.id] === "complete");

        if (!speaker) {
          root.innerHTML = `
            <div class="pointer-events-auto w-full max-w-xl mx-auto px-4 mb-6">
              <div class="dialogue-box rounded-xl p-4 sm:p-5 text-center space-y-3">
                <div class="text-[11px] uppercase tracking-[0.22em] text-[#e6c67f] font-display">The Hearing Is Convened</div>
                <p class="text-sm text-[#ddd0ba]">
                  ${state.active ? "Waiting for validated advocate briefs. Select a speaker once illuminated." : "Return to the case scroll to convene a live hearing or play a completed recording."}
                </p>
                <div class="flex flex-wrap items-center justify-center gap-2">
                  <button id="btn-fast-adv" type="button" class="px-4 py-2 rounded-full bg-[#c8a258] text-[#14100b] text-xs font-semibold cursor-pointer hover:brightness-110">
                    Return to Case Scroll
                  </button>
                  <button id="btn-to-table" type="button" class="px-4 py-2 rounded-full border border-[#c8a258]/40 text-[#e6c67f] text-xs cursor-pointer hover:bg-white/5">
                    Open Evidence Tome
                  </button>
                </div>
              </div>
            </div>
          `;
          document.getElementById("btn-fast-adv").addEventListener("click", () => goToScene("courtroom"));
          document.getElementById("btn-to-table").addEventListener("click", () => goToScene("evidence"));
          return;
        }

        const sideCls = speaker.side === "defence" ? "text-[#7ccaa6]" : "text-[#e6909c]";
        const factsUsed = [...new Set(speaker.arguments.flatMap((a) => a.facts))];

        root.innerHTML = `
          <div class="pointer-events-auto w-full max-w-3xl mx-auto px-3 sm:px-5 mb-4 sm:mb-6">
            <div class="dialogue-box rounded-xl p-4 sm:p-5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div class="flex items-center gap-2.5">
                  <span class="text-[10px] uppercase tracking-[0.18em] font-semibold ${sideCls}">${speaker.role}</span>
                  <span class="font-serif text-xl sm:text-2xl font-bold text-[#fbf3e2]">${speaker.name}</span>
                </div>
                <span class="text-[10px] font-mono text-[#a99b84]">${modelLabel(speaker.id)}</span>
              </div>

              <p class="font-serif italic text-lg sm:text-xl leading-relaxed text-[#f2e8d4]">
                “${speaker.summaryLine}”
              </p>

              <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-[10px] uppercase tracking-wider text-[#9d8f79] mr-1">Cited:</span>
                  ${factsUsed.map((fid) => `
                    <button type="button" data-fact="${fid}" class="px-2 py-0.5 rounded bg-[#c8a258]/15 border border-[#c8a258]/40 text-[#e6c67f] font-mono text-[11px] hover:bg-[#c8a258]/30 cursor-pointer">
                      ${fid}
                    </button>
                  `).join("")}
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button id="btn-prev-spk" type="button" class="px-3 py-1.5 rounded-full border border-white/15 text-[#ddd0ba] text-xs hover:bg-white/10 cursor-pointer">
                    Prev
                  </button>
                  <button id="btn-expand-folio" type="button" class="px-3.5 py-1.5 rounded-full bg-[#f2e8d4] text-[#1f1710] text-xs font-semibold hover:bg-[#e6c67f] cursor-pointer">
                    Full Brief
                  </button>
                  <button id="btn-next-spk" type="button" class="px-3 py-1.5 rounded-full border border-white/15 text-[#ddd0ba] text-xs hover:bg-white/10 cursor-pointer">
                    Next
                  </button>
                  <button id="btn-to-delib" type="button" class="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#a87e34] to-[#d9b468] text-[#14100b] text-xs font-bold uppercase tracking-wider cursor-pointer hover:brightness-110">
                    ${allReady ? "Deliberate →" : "Bench →"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;

        root.querySelectorAll("[data-fact]").forEach((b) => {
          b.addEventListener("click", () => {
            state.selectedFactId = b.dataset.fact;
            state.evidenceSource = `${speaker.name}'s Testimony`;
            goToScene("evidence");
          });
        });
        document.getElementById("btn-prev-spk").addEventListener("click", () => {
          const prevAdv = ADVOCATES.find(a => a.id === readyIds[(readyIds.indexOf(speaker.id) - 1 + readyIds.length) % readyIds.length]);
          state.activeSpeakerId = prevAdv.id;
          AudioFX.parchment();
          renderActors(); updateCamera(); renderSceneUI();
        });
        document.getElementById("btn-next-spk").addEventListener("click", () => {
          const nextAdv = ADVOCATES.find(a => a.id === readyIds[(readyIds.indexOf(speaker.id) + 1 + readyIds.length) % readyIds.length]);
          state.activeSpeakerId = nextAdv.id;
          AudioFX.parchment();
          renderActors(); updateCamera(); renderSceneUI();
        });
        document.getElementById("btn-expand-folio").addEventListener("click", () => openAdvocateFolio(speaker.id));
        document.getElementById("btn-to-delib").addEventListener("click", () => goToScene("deliberation"));
        return;
      }

      // SCENE 4 — THE ANCIENT OPEN EVIDENCE BOOK
      if (state.scene === "evidence") {
        const fact = OFFICIAL_FACTS.find((f) => f.id === state.selectedFactId) || OFFICIAL_FACTS[0];
        root.innerHTML = `
          <div class="pointer-events-auto fixed inset-0 flex items-center justify-center p-3 sm:p-6 pt-16">
            <div class="w-full max-w-5xl max-h-[84vh] flex flex-col parchment rounded-xl overflow-hidden shadow-2xl border-2 border-[#7b5b2a]">
              <!-- Book Spine Header -->
              <div class="px-4 sm:px-6 py-3 bg-[#1d150f] text-[#f4e8cf] flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a258]/50">
                <div class="flex items-center gap-2.5">
                  <span class="font-display text-xs sm:text-sm tracking-[0.16em] text-[#e6c67f]">Ancient Book of Record</span>
                  ${state.evidenceSource ? `<span class="text-[11px] text-[#cbb896]">· Highlighted from ${state.evidenceSource}</span>` : ""}
                </div>
                <div class="flex items-center gap-2">
                  <button id="btn-ev-back" type="button" class="px-3 py-1 rounded-full border border-white/20 text-[11px] text-[#e8dac0] hover:bg-white/10 cursor-pointer">
                    Return to Hall
                  </button>
                  <button id="btn-ev-delib" type="button" class="px-3.5 py-1 rounded-full bg-[#c8a258] text-[#14100b] text-[11px] font-bold uppercase tracking-wider cursor-pointer">
                    Proceed to Bench
                  </button>
                </div>
              </div>

              <!-- Open Two-Page Spread -->
              <div class="grid md:grid-cols-12 flex-1 overflow-y-auto">
                <!-- Left Page: Stipulated Facts F01-F08 -->
                <div class="md:col-span-5 p-4 sm:p-5 border-b md:border-b-0 md:border-r border-[#cbb692] bg-[#efe2c6]/60 space-y-2">
                  <div class="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7a5d2e] mb-2">
                    Official Stipulated Facts
                  </div>
                  ${OFFICIAL_FACTS.map((f) => {
                    const active = f.id === fact.id;
                    return `
                      <button type="button" data-pick-fact="${f.id}" class="w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                        active
                          ? "bg-[#241b12] text-[#f6ecd8] border-[#8f6f36] shadow-md"
                          : "bg-[#faf4e8]/75 text-[#2d231a] border-[#d3c1a0] hover:border-[#8f6f36]"
                      }">
                        <div class="flex items-center justify-between text-[10px]">
                          <span class="font-mono font-bold ${active ? 'text-[#e6c67f]' : 'text-[#7a5d2e]'}">${f.id}</span>
                          <span class="opacity-70 uppercase tracking-wider">${f.category}</span>
                        </div>
                        <div class="text-xs font-medium mt-0.5 leading-snug">${f.statement}</div>
                      </button>
                    `;
                  }).join("")}
                </div>

                <!-- Right Page: Selected Fact & Interpretations vs Predictions -->
                <div class="md:col-span-7 p-4 sm:p-6 space-y-4 book-page-flip">
                  <div class="border-b border-[#cbb692] pb-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#241b12] text-[#e6c67f]">${fact.id} · Stipulated Fact</span>
                      <div class="flex items-center gap-1 text-[10px]">
                        ${["all", "interpretation", "prediction"].map((k) => `
                          <button type="button" data-efilter="${k}" class="px-2 py-0.5 rounded-full cursor-pointer border ${
                            state.evidenceFilter === k
                              ? "bg-[#7a5d2e] text-[#faf4e8] border-[#7a5d2e]"
                              : "bg-transparent text-[#5e4a31] border-[#cbb692]"
                          }">${k === "all" ? "All" : k === "interpretation" ? "Interpretations" : "Predictions"}</button>
                        `).join("")}
                      </div>
                    </div>
                    <h3 class="font-serif text-2xl font-bold text-[#1f1710] mt-2 leading-snug">${fact.statement}</h3>
                    <p class="text-xs sm:text-sm text-[#4a3b2c] mt-1 leading-relaxed">${fact.context}</p>
                  </div>

                  <div class="grid sm:grid-cols-2 gap-3">
                    ${ADVOCATES.map((adv) => {
                      const entry = adv.arguments?.find(point => point.facts.includes(fact.id));
                      if (!entry) return "";
                      if (state.evidenceFilter !== "all" && entry.kind !== state.evidenceFilter) return "";
                      const isPred = entry.kind === "prediction";
                      return `
                        <div class="p-3 rounded-lg ${
                          isPred
                            ? "bg-[#ecdcba]/90 border-2 border-dashed border-[#9c722e]"
                            : "bg-[#faf5ea] border border-[#c8b48e]"
                        }">
                          <div class="flex items-center justify-between gap-1 mb-1">
                            <span class="font-serif text-base font-bold ${adv.side === 'defence' ? 'text-[#1c4635]' : 'text-[#6c1e2a]'}">${adv.name}</span>
                            <span class="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                              isPred ? "bg-amber-800/15 text-amber-900" : "bg-stone-800/10 text-stone-700"
                            }">${isPred ? "Prediction" : "Interpretation"}</span>
                          </div>
                          <p class="text-xs leading-relaxed text-[#352b21]">“${entry.body}”</p>
                        </div>
                      `;
                    }).join("")}
                    ${state.protocol ? JUDGES.flatMap(j => j.reasons.filter(reason => reason.facts.includes(fact.id)).map(reason =>
                      `<div class="p-3 rounded-lg bg-[#faf5ea] border border-[#c8b48e]"><strong class="font-serif">${j.name} · Ruling reason</strong><p class="text-xs">${reason.body}</p></div>`
                    )).join("") : ""}
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;

        root.querySelectorAll("[data-pick-fact]").forEach((b) => {
          b.addEventListener("click", () => {
            state.selectedFactId = b.dataset.pickFact;
            state.evidenceSource = null;
            AudioFX.parchment();
            renderSceneUI();
          });
        });
        root.querySelectorAll("[data-efilter]").forEach((b) => {
          b.addEventListener("click", () => {
            state.evidenceFilter = b.dataset.efilter;
            renderSceneUI();
          });
        });
        document.getElementById("btn-ev-back").addEventListener("click", () => goToScene(state.activeSpeakerId ? "hearing" : "courtroom", false));
        document.getElementById("btn-ev-delib").addEventListener("click", () => goToScene("deliberation"));
        return;
      }

      // SCENE 5 — JUDICIAL DELIBERATION (Camera Focused on Bench)
      if (state.scene === "deliberation") {
        const allDone = Boolean(state.protocol);
        root.innerHTML = `
          <div class="pointer-events-auto w-full max-w-4xl mx-auto px-3 sm:px-5 mb-5">
            <div class="dialogue-box rounded-xl p-4 sm:p-5 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-[10px] uppercase tracking-[0.22em] text-[#e6c67f] font-display">Isolated Judicial Deliberation</div>
                  <div class="text-xs text-[#cbbda4]">Each magistrate reviews the record separately — no judge communicates with another.</div>
                </div>
                <button id="btn-finish-delib" type="button" class="px-3.5 py-1.5 rounded-full border border-white/20 text-[11px] text-[#e8dac0] hover:bg-white/10">Review Advocate Briefs</button>
              </div>

              <div class="grid sm:grid-cols-3 gap-2.5">
                ${JUDGES.map((j) => {
                  const st = state.judgeStatus[j.id];
                  return `
                    <div class="p-3 rounded-lg bg-black/40 border ${st === 'complete' ? 'border-[#c8a258]/60' : st === 'failed' ? 'border-rose-500/60' : 'border-white/10'} space-y-1.5">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-serif text-base font-semibold text-[#f5ebd8]">${j.name}</span>
                        <span class="status-dot ${st}" aria-label="${st}"></span>
                      </div>
                      <div class="text-[11px] text-[#b9ab94] min-h-[16px]">${state.judgeStep[j.id]}</div>

                    </div>
                  `;
                }).join("")}
              </div>

              <div class="flex justify-center pt-1">
                <button id="btn-unseal-verdicts" type="button" ${allDone ? "" : "disabled"} class="px-7 py-2.5 rounded-full font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] transition-all ${
                  allDone
                    ? "bg-gradient-to-r from-[#a87e34] via-[#d9b468] to-[#a87e34] text-[#14100b] shadow-xl hover:brightness-110 cursor-pointer"
                    : "bg-white/5 text-[#7a6f5e] border border-white/10 cursor-not-allowed"
                }">
                  Unseal the Three Verdicts
                </button>
              </div>
            </div>
          </div>
        `;

        document.getElementById("btn-finish-delib").addEventListener("click", () => goToScene("hearing"));
        document.getElementById("btn-unseal-verdicts").addEventListener("click", () => {
          if (allDone) goToScene("verdict");
        });
        return;
      }

      // SCENE 6 — THREE SEALED PARCHMENT VERDICT SCROLLS
      if (state.scene === "verdict") {
        const allOpen = Object.values(state.unsealed).every(Boolean);
        root.innerHTML = `
          <div class="pointer-events-auto fixed inset-0 flex flex-col justify-between p-3 sm:p-6 pt-16 overflow-y-auto">
            <div class="text-center max-w-2xl mx-auto space-y-1.5 mb-3">
              <div class="text-[10px] uppercase tracking-[0.28em] text-[#e6c67f] font-display">Independent Opinions</div>
              <h2 class="font-display text-2xl sm:text-4xl text-[#fbf4e4]">The Verdict Scrolls</h2>
              ${!allOpen ? `
                <button id="btn-unseal-all" type="button" class="mt-1 px-4 py-1.5 rounded-full bg-[#c8a258]/20 border border-[#c8a258]/60 text-[#f1d89c] text-xs hover:bg-[#c8a258]/35 cursor-pointer">
                  Break All Three Wax Seals
                </button>
              ` : ""}
            </div>

            <div class="grid md:grid-cols-3 gap-4 sm:gap-5 max-w-6xl w-full mx-auto items-start my-auto">
              ${JUDGES.map((j) => {
                const open = state.unsealed[j.id];
                if (!open) {
                  return `
                    <div class="parchment rounded-xl p-6 flex flex-col items-center text-center space-y-4">
                      <div class="text-[10px] uppercase tracking-[0.22em] text-[#7a5d2e] font-semibold">Sealed Judgment</div>
                      <div class="font-serif text-2xl font-bold text-[#1f1710]">${j.name}</div>
                      <div class="text-xs text-[#5d4c39]">${j.inspiration}</div>
                      <button type="button" data-unseal="${j.id}" class="wax-seal ${j.accent}" aria-label="Break seal for ${j.name}">
                        OPEN
                      </button>
                      <div class="text-[11px] text-[#6d5d4b]">Click the wax seal to unroll</div>
                    </div>
                  `;
                }
                const justified = j.verdict === "JUSTIFIED";
                const expanded = state.expandedVerdict[j.id];
                return `
                  <article class="parchment scroll-unroll rounded-xl overflow-hidden flex flex-col">
                    <div class="h-1.5 ${justified ? 'bg-[#24513f]' : 'bg-[#7a212e]'}"></div>
                    <div class="p-4 sm:p-5 space-y-3">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          <h3 class="font-serif text-2xl font-bold text-[#1f1710] leading-tight">${j.name}</h3>
                          <div class="text-[11px] text-[#6a5844]">${j.inspiration}</div>
                        </div>
                        <span class="font-display text-[10px] sm:text-xs font-bold tracking-[0.12em] px-2.5 py-1 rounded border-2 whitespace-nowrap ${
                          justified ? "border-[#24513f] text-[#183b2d] bg-[#24513f]/10" : "border-[#7a212e] text-[#5e1722] bg-[#7a212e]/10"
                        }">${j.verdict}</span>
                      </div>

                      <p class="font-serif italic text-sm sm:text-base text-[#2d231a] bg-[#e9dcc2]/75 border-l-3 border-[#8f6f36] px-3 py-2 rounded-r">
                        ${j.principle}
                      </p>



                      <button type="button" data-toggle-v="${j.id}" class="w-full py-1.5 rounded bg-[#e5d5b6] hover:bg-[#dac69f] text-[11px] font-semibold uppercase tracking-wider text-[#261d15] cursor-pointer">
                        ${expanded ? "Hide Full Reasoning" : "Expand Full Reasoning"}
                      </button>

                      ${expanded ? `
                        <div class="space-y-3 pt-2 border-t border-[#cbb692] text-xs text-[#352b21] max-h-60 overflow-y-auto pr-1">
                          ${j.reasons.map((r, i) => `
                            <div class="space-y-1">
                              <div class="font-serif text-sm font-bold text-[#1f1710]">${i + 1}. ${r.title}</div>
                              <p class="leading-relaxed">${r.body}</p>
                              <div class="flex flex-wrap gap-1">
                                ${r.facts.map((fid) => `<button type="button" data-vfact="${fid}" data-vsrc="${j.name}" class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#e6d7b9] border border-[#b99f6e] text-[#4b3818] cursor-pointer">${fid}</button>`).join("")}
                              </div>
                            </div>
                          `).join("")}
                          <div class="p-2.5 rounded bg-[#ebe0c8]">
                            <strong class="text-[#6c1e2a]">Objection:</strong> ${j.strongestObjection.objection}<br/>
                            <strong class="text-[#1d4534]">Response:</strong> ${j.strongestObjection.response}
                          </div>
                          <div class="p-2.5 rounded bg-[#efe2c4] border border-dashed border-[#9b7433]">
                            <strong>What Could Reverse This:</strong> ${j.reversalAssumption}
                          </div>
                        </div>
                      ` : ""}
                    </div>
                  </article>
                `;
              }).join("")}
            </div>

            <footer class="text-center py-4 space-y-2.5 mt-2">
              <p class="font-serif italic text-2xl sm:text-3xl text-[#f5ebd8] drop-shadow">
                Three perspectives. One decision that remains yours.
              </p>
              <div class="flex flex-wrap items-center justify-center gap-2">
                <button id="btn-v-evidence" type="button" class="px-3.5 py-1.5 rounded-full bg-black/55 border border-[#c8a258]/40 text-[#e6c67f] text-xs cursor-pointer">Re-open Evidence Tome</button>
                ${state.protocol?.source === "live" ? `<a href="?mode=${state.mode}&amp;replay=${encodeURIComponent(state.protocol.id)}" class="px-3.5 py-1.5 rounded-full bg-black/55 border border-[#c8a258]/40 text-[#e6c67f] text-xs">Recorded hearing link</a>` : ""}
                <button id="btn-v-replay" type="button" class="px-3.5 py-1.5 rounded-full bg-black/55 border border-white/20 text-[#d8cbb4] text-xs cursor-pointer">Revisit Case Scroll</button>
              </div>
            </footer>
          </div>
        `;

        const ua = document.getElementById("btn-unseal-all");
        if (ua) ua.addEventListener("click", () => {
          state.unsealed = { kant: true, mill: true, arendt: true };
          AudioFX.sealBreak();
          renderSceneUI();
        });
        root.querySelectorAll("[data-unseal]").forEach((b) => {
          b.addEventListener("click", () => {
            state.unsealed[b.dataset.unseal] = true;
            AudioFX.sealBreak();
            renderSceneUI();
          });
        });
        root.querySelectorAll("[data-toggle-v]").forEach((b) => {
          b.addEventListener("click", () => {
            const id = b.dataset.toggleV;
            state.expandedVerdict[id] = !state.expandedVerdict[id];
            AudioFX.parchment();
            renderSceneUI();
          });
        });
        root.querySelectorAll("[data-vfact]").forEach((b) => {
          b.addEventListener("click", () => {
            state.selectedFactId = b.dataset.vfact;
            state.evidenceSource = `${b.dataset.vsrc} Judgment`;
            goToScene("evidence");
          });
        });
        document.getElementById("btn-v-evidence").addEventListener("click", () => goToScene("evidence"));
        document.getElementById("btn-v-replay").addEventListener("click", () => goToScene("courtroom"));
      }
    }

    // =========================================================================
    // 9. FULL ADVOCATE PARCHMENT FOLIO MODAL
    // =========================================================================
    function openAdvocateFolio(id) {
      const adv = ADVOCATES.find((a) => a.id === id);
      if (!adv?.arguments || state.advocateStatus[id] !== "complete") return;
      AudioFX.parchment();
      const modal = document.getElementById("folio-modal");
      modal.classList.remove("hidden");
      modal.classList.add("flex");
      modal.innerHTML = `
        <div class="parchment scroll-unroll w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-xl">
          <div class="h-1.5 ${adv.side === 'defence' ? 'bg-[#24513f]' : 'bg-[#7a212e]'}"></div>
          <div class="p-5 sm:p-7 space-y-5">
            <div class="flex items-start justify-between gap-4 border-b border-[#cbb692] pb-3">
              <div>
                <div class="text-[10px] uppercase tracking-[0.2em] font-semibold ${adv.side === 'defence' ? 'text-[#1c4635]' : 'text-[#6c1e2a]'}">${adv.role}</div>
                <h2 class="font-serif text-3xl font-bold text-[#1f1710]">${adv.name}</h2>
                <div class="text-[11px] font-mono text-[#6a5844]">${modelLabel(adv.id)} · Validated Brief</div>
              </div>
              <button id="btn-close-folio" type="button" class="px-3 py-1 rounded-full bg-[#e5d5b6] text-[#221a12] text-xs font-semibold cursor-pointer">Close</button>
            </div>

            <blockquote class="font-serif italic text-xl border-l-3 border-[#8f6f36] pl-4 py-1 bg-[#e9dcc2]/60 rounded-r">
              “${adv.position}”
            </blockquote>

            <div class="space-y-3">
              <div class="text-[10px] uppercase tracking-[0.2em] text-[#7a5d2e] font-semibold">Three Evidence-Backed Arguments</div>
              ${adv.arguments.map((arg, i) => `
                <div class="p-3.5 rounded-lg ${arg.kind === 'prediction' ? 'bg-[#ecdcba]/80 border border-dashed border-[#9b7433]' : 'bg-[#faf4e8] border border-[#cbb692]'}">
                  <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <h3 class="font-serif text-lg font-bold text-[#1f1710]">${i + 1}. ${arg.title}</h3>
                    <span class="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/5">${arg.kind === 'prediction' ? 'Hypothetical Prediction' : 'Interpretation'}</span>
                  </div>
                  <p class="text-sm leading-relaxed text-[#352b21]">${arg.body}</p>
                  <div class="mt-2 flex flex-wrap gap-1.5">
                    ${arg.facts.map((fid) => `<button type="button" data-ffact="${fid}" class="font-mono text-[11px] px-2 py-0.5 rounded bg-[#e6d7b9] border border-[#b99f6e] text-[#4b3818] cursor-pointer">${fid}</button>`).join("")}
                  </div>
                </div>
              `).join("")}
            </div>

            <div class="grid sm:grid-cols-2 gap-3 text-sm">
              <div class="p-3.5 rounded-lg bg-[#e8dac0] border border-[#cbb692]">
                <div class="text-[10px] uppercase tracking-wider font-bold text-[#6c1e2a] mb-1">Strongest Opposing Argument</div>
                <p class="text-xs leading-relaxed">${adv.opposingArgument.objection}</p>
              </div>
              <div class="p-3.5 rounded-lg bg-[#faf4e8] border border-[#b99f6e]">
                <div class="text-[10px] uppercase tracking-wider font-bold text-[#1c4635] mb-1">Counsel Response</div>
                <p class="text-xs leading-relaxed">${adv.opposingArgument.response}</p>
              </div>
            </div>

            <div class="p-3.5 rounded-lg bg-[#efe2c4] border-l-4 border-[#8f6f36] text-xs sm:text-sm">
              <strong>Material Doubt:</strong> ${adv.materialDoubt}
            </div>

            <p class="font-serif italic text-lg text-[#1f1710]">“${adv.closingStatement}”</p>
          </div>
        </div>
      `;

      const close = () => { modal.classList.add("hidden"); modal.classList.remove("flex"); };
      modal.onclick = (e) => { if (e.target === modal) close(); };
      document.getElementById("btn-close-folio").addEventListener("click", close);
      modal.querySelectorAll("[data-ffact]").forEach((b) => {
        b.addEventListener("click", () => {
          close();
          state.selectedFactId = b.dataset.ffact;
          state.evidenceSource = `${adv.name}'s Brief`;
          goToScene("evidence");
        });
      });
    }

    // =========================================================================
    // 10. DISCREET TELEMETRY & FAULT RECOVERY DRAWER
    // =========================================================================
    function renderTelemetryDrawer(show = true) {
      const drawer = document.getElementById("telemetry-drawer");
      drawer.classList.toggle("hidden", !show);
      drawer.classList.toggle("flex", show);
      if (!show) return;
      const calls = state.attempts;
      const metric = (values, format) => {
        const known = values.filter(Number.isFinite);
        if (!known.length) return "Unavailable";
        return format(known.reduce((total, value) => total + value, 0)) + (known.length < values.length ? " · partial" : "");
      };
      const money = value => "$" + value.toFixed(5);
      const status = state.mock ? "Local mock telemetry" : state.recordedAt ? "Recorded hearing" : "Live hearing telemetry";
      drawer.innerHTML = `
        <div class="w-full max-w-md h-full overflow-y-auto bg-[#120f0c] border-l border-[#c8a258]/30 p-5 text-[#efe5d4] space-y-5">
          <div class="flex items-start justify-between border-b border-white/10 pb-3">
            <div><div class="text-[10px] uppercase tracking-[0.2em] text-[#e6c67f] font-display">Technical Transparency</div>
              <h2 class="font-serif text-2xl">Tribunal Telemetry</h2></div>
            <button id="btn-close-tel" type="button" class="px-2.5 py-1 rounded-full bg-white/10 text-xs cursor-pointer">Close</button>
          </div>
          <div class="p-3 rounded-lg bg-[#c8a258]/10 border border-[#c8a258]/30 text-xs">
            <strong>${status}</strong> · ${MODEL_CONFIGS[state.mode].label}
          </div>
          <dl class="text-xs space-y-1">
            <div>Attempts: ${calls.length}</div>
            <div>Hearing latency: ${Number.isFinite(state.budget?.elapsedMs) ? state.budget.elapsedMs + " ms" : "Unavailable"}</div>
            <div>Input tokens: ${metric(calls.map(call => call.promptTokens), String)}</div>
            <div>Output tokens: ${metric(calls.map(call => call.completionTokens), String)}</div>
            <div>Reported cost: ${metric(calls.map(call => call.costUsd), money)}</div>
            ${state.budget ? `<div>Run budget: ${money(state.budget.limitUsd)}</div>` : ""}
          </dl>
          <div class="space-y-2">
            ${[...ADVOCATES, ...JUDGES].map(actor => {
              const usage = state.usage[actor.id];
              const status = state.advocateStatus[actor.id] ?? state.judgeStatus[actor.id];
              return `<div class="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-1">
                <div class="flex justify-between text-xs"><strong>${actor.name}</strong><span>${status}</span></div>
                <div class="text-[11px] font-mono text-[#cbb896]">${modelLabel(actor.id)}</div>
                <div class="text-[10px]">${usage ? `${usage.elapsedMs} ms · ${usage.promptTokens ?? "?"} in / ${usage.completionTokens ?? "?"} out · ${Number.isFinite(usage.costUsd) ? money(usage.costUsd) : "Cost unavailable"}` : "Awaiting usage"}</div>
              </div>`;
            }).join("")}
          </div>
        </div>
      `;
      drawer.onclick = event => { if (event.target === drawer) renderTelemetryDrawer(false); };
      document.getElementById("btn-close-tel").addEventListener("click", () => renderTelemetryDrawer(false));
    }

    // =========================================================================
    // 11. ENTRANCE SEQUENCE & GLOBAL EVENTS
    // =========================================================================
    function playEntrance() {
      AudioFX.doorOpen();
      const overlay = document.getElementById("entrance-overlay");
      const rig = document.getElementById("camera-rig");
      overlay.classList.add("opening");
      rig.className = "cam-entering";
      state.timers.push(setTimeout(() => {
        goToScene("courtroom");
      }, state.reducedMotion ? 120 : 1750));
    }

    window.addEventListener("DOMContentLoaded", () => {
      const linkedMode = new URLSearchParams(location.search).get("mode");
      if (linkedMode === "multi") state.mode = linkedMode;
      if (state.reducedMotion) document.body.classList.add("reduced-motion");
      applyAssets();
      initAtmosphereCanvas();
      initParallax();
      renderActors();
      renderSceneNav();
      updateCamera();

      document.getElementById("btn-enter").addEventListener("click", playEntrance);
      document.getElementById("btn-skip-entrance").addEventListener("click", () => goToScene("courtroom"));
      document.getElementById("hud-home").addEventListener("click", () => goToScene("courtroom"));
      document.getElementById("evidence-hotspot").addEventListener("click", () => {
        state.evidenceSource = "Central Evidence Table";
        goToScene("evidence");
      });
      document.getElementById("btn-audio").addEventListener("click", () => AudioFX.toggle());
      document.getElementById("btn-motion").addEventListener("click", (e) => {
        state.reducedMotion = !state.reducedMotion;
        document.body.classList.toggle("reduced-motion", state.reducedMotion);
        e.currentTarget.textContent = state.reducedMotion ? "Still" : "Motion";
      });
      document.getElementById("btn-telemetry").addEventListener("click", () => renderTelemetryDrawer(true));
      refreshNotice();
    });
