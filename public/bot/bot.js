/* Rimuru Assistant — bot page behaviour
   Stats come from ./stats.json only. No duplicated fallback numbers. */

(() => {
  "use strict";

  /* A script error must not leave the reveal sections invisible. */
  window.addEventListener("error", () => {
    document.documentElement.classList.remove("js");
  });

  const GROUP_LINK = "https://chat.whatsapp.com/DXPU5F2cePXEaysvcImdUy";
  const FEATURES = 303;
  const RPG_FEATURES = 161;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gsap = window.gsap || null;
  const ScrollTrigger = window.ScrollTrigger || null;
  const canAnimate = !reduceMotion.matches && !!gsap;
  const useScroll = canAnimate && !!ScrollTrigger;

  if (canAnimate) document.documentElement.classList.add("gsap");

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");
  const fmtPct = (n) => (Math.round(n * 10) / 10).toLocaleString("id-ID") + "%";

  /* ---------- theme ---------- */

  const root = document.documentElement;
  const themeBtn = $("themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function paintTheme(theme) {
    root.dataset.theme = theme;
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#EEF5FC" : "#0A1220");
    if (themeBtn) {
      const next = theme === "light" ? "gelap" : "terang";
      themeBtn.setAttribute("aria-label", "Aktifkan tema " + next);
      themeBtn.setAttribute("aria-pressed", String(theme === "light"));
    }
    try { localStorage.setItem("theme", theme); } catch (e) { /* private mode */ }
  }

  if (themeBtn) {
    paintTheme(root.dataset.theme === "light" ? "light" : "dark");
    themeBtn.addEventListener("click", () => {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      if (document.startViewTransition && !reduceMotion.matches) {
        document.startViewTransition(() => paintTheme(next));
      } else {
        paintTheme(next);
      }
    });
  }

  /* ---------- toast ---------- */

  const toastEl = $("toast");
  let toastTimer = 0;

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  /* ---------- chat simulator ---------- */

  const chatBox = $("chatBox");
  const phoneState = $("phoneState");
  let statsData = null;
  let chatTimers = [];
  let chatTl = null;
  let currentSim = "default";

  function chatLater(fn, ms) {
    if (chatTl) {
      chatTl.call(fn, null, ms / 1000);
      return;
    }
    chatTimers.push(setTimeout(fn, ms));
  }

  const TICKS =
    '<span class="ticks" aria-hidden="true"><svg viewBox="0 0 18 12" width="15" height="11">' +
    '<path d="M1 6.5 4.2 9.7 11 3"></path><path d="M6.5 6.5 9.7 9.7 16.5 3"></path></svg></span>';

  function listRows(items) {
    return items
      .map((f) => '<span class="row"><span>' + f.label + "</span><span class=\"num\">" + fmt(f.hits) + "x</span></span>")
      .join("");
  }

  function defaultMenuMessage() {
    const count = statsData && typeof statsData.features === "number" ? statsData.features : FEATURES;
    const top = statsData && Array.isArray(statsData.top_features) ? statsData.top_features.slice(0, 3) : [];
    const head =
      "<b>Rimuru Assistant</b><br>" +
      count +
      " perintah, " +
      RPG_FEATURES +
      " di antaranya RPG Tempest.";
    const tail = top.length ? " Paling sering dipakai:" + listRows(top) : " Ketik .menu untuk daftar lengkap.";
    return head + tail;
  }

  function getSimMessages(key) {
    if (key === "rpg") {
      return [
        { dir: "out", html: '<span class="cmd">.tutorial</span>', time: "09.40" },
        { dir: "in", html: "<b>Tutorial RPG Tempest</b><br>Mulai dari kerja dulu, kumpulin uang, baru masuk Labirin Tempest. Guild dan pet nyusul.", time: "09.40" },
        { dir: "out", html: '<span class="cmd">.kerja</span>', time: "09.41" },
        { dir: "in", html: '<b>Kerja selesai</b><br>Upah masuk ke dompet RPG-mu. Cek profil dengan <span class="cmd">.profilerpg</span>.', time: "09.41" }
      ];
    }
    if (key === "tiktok") {
      return [
        { dir: "out", html: '<span class="cmd">.tt</span> https://vt.tiktok.com/ZSYx9…', time: "09.42" },
        { dir: "in", html: "<b>TikTok Downloader</b><br>Video HD tanpa watermark, nih. Ukuran 4,2 MB.", time: "09.42" },
        { dir: "out", html: '<span class="cmd">.play</span> Lantas - Juicy Luicy', time: "09.43" },
        { dir: "in", html: "<b>Audio MP3 Terkirim</b><br>Juicy Luicy — Lantas (3:54 · 128kbps).", time: "09.43" }
      ];
    }
    if (key === "sticker") {
      return [
        { dir: "out", html: '<span class="cmd">.sticker</span> (balas foto/video)', time: "09.43" },
        { dir: "in", sticker: true, time: "09.43" },
        { dir: "out", html: '<span class="cmd">.brat</span> gass mabar malem ini', time: "09.44" },
        { dir: "in", html: "Stiker brat selesai dibuat dan langsung dikirim ke chat.", time: "09.44" }
      ];
    }
    if (key === "game") {
      return [
        { dir: "out", html: '<span class="cmd">.tebakbendera</span>', time: "09.45" },
        { dir: "in", html: "<b>Tebak Bendera #42</b><br>Negara manakah ini? Waktu 30 detik.<br><span>Petunjuk: J _ P _ N G</span>", time: "09.45" },
        { dir: "out", html: "Jepang", time: "09.45" },
        { dir: "in", html: '<b>Benar!</b> +25 poin untuk kamu. Cek papan skor dengan <span class="cmd">.topskor</span>.', time: "09.45" }
      ];
    }
    if (key === "playcall") {
      return [
        { dir: "out", html: '<span class="cmd">.playcall</span> audio Dewa 19 - Kangen', time: "09.47" },
        { dir: "in", html: "<b>Playcall</b><br>Menyiapkan lagu dan memulai panggilan ke nomormu. Angkat ya.", time: "09.47" },
        { dir: "in", html: 'Panggilan tersambung, lagu sedang diputar. Ketik <span class="cmd">.playcall</span> lagi untuk ganti lagu tanpa memutus panggilan.', time: "09.47" }
      ];
    }
    if (key === "sholat") {
      return [
        { dir: "out", html: '<span class="cmd">.sholat</span> Surabaya', time: "09.46" },
        {
          dir: "in",
          html:
            '<b>Jadwal Sholat — Surabaya</b><span class="row"><span>Subuh</span><span class="num">03.52</span></span>' +
            '<span class="row"><span>Dzuhur</span><span class="num">11.24</span></span>' +
            '<span class="row"><span>Ashar</span><span class="num">14.48</span></span>' +
            '<span class="row"><span>Maghrib</span><span class="num">17.36</span></span>' +
            '<span class="row"><span>Isya</span><span class="num">18.49</span></span>',
          time: "09.46"
        }
      ];
    }
    return [
      { dir: "out", html: '<span class="cmd">.menu</span>', time: "09.41" },
      { dir: "in", html: defaultMenuMessage(), time: "09.41" },
      { dir: "out", html: '<span class="cmd">.tt</span> https://vt.tiktok.com/…', time: "09.42" },
      { dir: "in", html: "Video terkirim tanpa watermark. Ada lagi yang mau diunduh?", time: "09.42" },
      { dir: "out", html: '<span class="cmd">.sticker</span>', time: "09.43" },
      { dir: "in", sticker: true, time: "09.43" }
    ];
  }

  function buildMessage(m) {
    const node = document.createElement("div");
    node.className = "msg " + (m.dir === "out" ? "msg-out" : "msg-in");
    const bubble = document.createElement("div");
    bubble.className = "bubble";

    if (m.sticker) {
      node.classList.add("sticker");
      const img = document.createElement("img");
      img.src = "mascot-slime.png";
      img.alt = "Stiker slime Rimuru";
      img.width = 104;
      img.height = 104;
      img.loading = "lazy";
      bubble.appendChild(img);
    } else {
      bubble.innerHTML = m.html;
    }

    const meta = document.createElement("span");
    meta.className = "msg-time";
    meta.textContent = m.time;
    if (m.dir === "out") meta.insertAdjacentHTML("beforeend", TICKS);
    bubble.appendChild(meta);
    node.appendChild(bubble);
    return node;
  }

  function markTails(nodes) {
    nodes.forEach((node, i) => {
      const next = nodes[i + 1];
      const sameNext = next && next.classList[1] === node.classList[1];
      if (!sameNext) node.classList.add("tail");
    });
  }

  /* Ritme simulasi dibuat seperti orang chat sungguhan: bot baru "mengetik"
     setelah jeda reaksi, lama mengetik mengikuti panjang balasan, dan pesan
     berikutnya menunggu lawan bicara membaca dulu. Semua dalam milidetik. */
  const SIM_START = 300;
  const SIM_REACTION = 520;
  const SIM_FOLLOW_UP = 280;
  const SIM_TYPING_BASE = 750;
  const SIM_TYPING_PER_CHAR = 12;
  const SIM_TYPING_MIN = 1100;
  const SIM_TYPING_MAX = 2200;
  const SIM_STICKER_TYPING = 1100;
  const SIM_FOLLOW_UP_TYPING_MAX = 1300;
  const SIM_COMPOSE_BASE = 850;
  const SIM_COMPOSE_PER_CHAR = 32;
  const SIM_COMPOSE_MIN = 1000;
  const SIM_COMPOSE_MAX = 1800;
  const SIM_DOUBLE_TAP = 450;

  const clampMs = (value, min, max) => Math.min(max, Math.max(min, value));

  function plainText(m) {
    if (m.sticker) return "";
    return (m.html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function typingTime(msgs, i) {
    const followUp = i > 0 && msgs[i - 1].dir === "in";
    if (msgs[i].sticker) return followUp ? 800 : SIM_STICKER_TYPING;
    const len = plainText(msgs[i]).length;
    if (followUp) return clampMs(600 + len * 7, 800, SIM_FOLLOW_UP_TYPING_MAX);
    return clampMs(SIM_TYPING_BASE + len * SIM_TYPING_PER_CHAR, SIM_TYPING_MIN, SIM_TYPING_MAX);
  }

  function composeTime(msgs, i) {
    const len = plainText(msgs[i]).length;
    return clampMs(SIM_COMPOSE_BASE + len * SIM_COMPOSE_PER_CHAR, SIM_COMPOSE_MIN, SIM_COMPOSE_MAX);
  }

  function scrollChat() {
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;
  }

  /* Keep only the messages that fit the phone: the top ones are already
     scrolled out of view, so dropping them changes nothing on screen.
     A little headroom is kept so a typing bubble never touches the header. */
  function trimChat() {
    if (!chatBox) return;
    let list = Array.from(chatBox.querySelectorAll(".msg.on:not(.typing)"));
    const maxHeight = chatBox.clientHeight - 28;
    while (list.length > 1) {
      const total = list.reduce((sum, el) => sum + el.offsetHeight + 8, 0);
      if (total <= maxHeight) break;
      list[0].remove();
      list = list.slice(1);
    }
    scrollChat();
  }

  function popIn(node) {
    if (!canAnimate) return;
    gsap.fromTo(
      node,
      { opacity: 0, y: 10, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power2.out", overwrite: true }
    );
  }

  function revealMessage(node, typing, isLast) {
    node.classList.add("on");
    popIn(node);
    if (isLast && typing) typing.remove();
    trimChat();
  }

  function playSim(key) {
    if (!chatBox) return;
    currentSim = key || currentSim;
    chatTimers.forEach(clearTimeout);
    chatTimers = [];
    if (chatTl) {
      chatTl.kill();
      chatTl = null;
    }

    const msgs = getSimMessages(currentSim);
    chatBox.innerHTML = "";
    if (phoneState) phoneState.textContent = "online";

    const nodes = msgs.map((m) => {
      const node = buildMessage(m);
      chatBox.appendChild(node);
      return node;
    });
    markTails(nodes);

    const typing = document.createElement("div");
    typing.className = "msg msg-in typing";
    typing.setAttribute("aria-hidden", "true");
    typing.innerHTML = '<div class="bubble"><span></span><span></span><span></span></div>';
    chatBox.appendChild(typing);
    scrollChat();

    if (reduceMotion.matches) {
      nodes.forEach((n) => n.classList.add("on"));
      typing.remove();
      trimChat();
      return;
    }

    if (canAnimate) chatTl = gsap.timeline();

    let t = SIM_START;
    let prevDir = "";

    nodes.forEach((node, i) => {
      const dir = msgs[i].dir;
      const isLast = i === msgs.length - 1;

      if (dir === "in") {
        const followUp = prevDir === "in";
        const typingStarts = t + (followUp ? SIM_FOLLOW_UP : SIM_REACTION);
        const messageAt = typingStarts + typingTime(msgs, i);

        chatLater(() => {
          typing.classList.add("on");
          popIn(typing);
          trimChat();
          if (phoneState) phoneState.textContent = "mengetik…";
        }, typingStarts);

        chatLater(() => {
          typing.classList.remove("on");
          revealMessage(node, typing, isLast);
          if (phoneState) phoneState.textContent = "online";
        }, messageAt);

        t = messageAt;
      } else {
        if (prevDir === "in") t += composeTime(msgs, i);
        else if (prevDir === "out") t += SIM_DOUBLE_TAP;
        chatLater(() => revealMessage(node, typing, isLast), t);
      }

      prevDir = dir;
    });
  }

  document.querySelectorAll(".sim-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sim-btn").forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      playSim(btn.dataset.sim);
    });
  });

  /* ---------- stats: fetch only ---------- */

  let counted = false;
  let tweens = [];
  const valueEls = () => [$("stTotal"), $("stUsers"), $("stToday"), $("stSuccess")].filter(Boolean);

  function stopTweens() {
    tweens.forEach((tw) => {
      if (typeof tw === "number") cancelAnimationFrame(tw);
      else if (tw && tw.kill) tw.kill();
    });
    tweens = [];
  }

  function setStat(el, text) {
    if (!el) return;
    el.textContent = text;
    el.dataset.value = text;
  }

  function tween(el, target, format, dur) {
    if (!el) return;
    if (reduceMotion.matches) {
      el.textContent = format(target);
      return;
    }
    if (canAnimate) {
      const state = { v: 0 };
      const tw = gsap.to(state, {
        v: target,
        duration: dur / 1000,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = format(state.v);
        },
        onComplete: () => {
          el.textContent = format(target);
        }
      });
      tweens.push(tw);
      return;
    }
    const t0 = performance.now();
    function frame(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(target * eased);
      if (p < 1) tweens.push(requestAnimationFrame(frame));
    }
    tweens.push(requestAnimationFrame(frame));
  }

  function runCountUp() {
    if (counted || !statsData) return;
    counted = true;
    stopTweens();
    tween($("stTotal"), statsData.total_hits, fmt, 900);
    tween($("stUsers"), statsData.users, fmt, 900);
    tween($("stToday"), statsData.hits_today, fmt, 700);
    tween($("stSuccess"), statsData.success_pct, fmtPct, 900);
  }

  function renderChart(daily) {
    const chart = $("chart");
    const labels = $("chartLabels");
    const hoverInfo = $("chartHoverInfo");
    if (!chart || !labels || !Array.isArray(daily) || !daily.length) return;

    const block = $("chartBlock");
    if (block) block.hidden = false;

    const max = Math.max.apply(null, daily.map((d) => d.hits).concat(1));
    const total = daily.reduce((sum, d) => sum + d.hits, 0);
    const avg = total / daily.length;
    const quiet = reduceMotion.matches;

    chart.innerHTML = "";
    labels.innerHTML = "";

    daily.forEach((day, i) => {
      const isToday = i === daily.length - 1;
      const pct = Math.max(3, Math.round((day.hits / max) * 100));

      const col = document.createElement("button");
      col.type = "button";
      col.className = "bar-col";
      col.style.setProperty("--h", pct + "%");
      col.style.setProperty("--i", String(i));
      col.setAttribute(
        "aria-label",
        day.label + ": " + fmt(day.hits) + " perintah" + (isToday ? " (hari ini)" : "")
      );
      col.innerHTML =
        '<span class="bar-val" aria-hidden="true">' + fmt(day.hits) + "</span>" +
        '<span class="bar' + (isToday ? " today" : "") + '" aria-hidden="true"></span>';

      const describe = () => {
        if (!hoverInfo) return;
        const diff = Math.round(((day.hits - avg) / avg) * 100);
        const sign = diff >= 0 ? "+" : "";
        hoverInfo.textContent = day.label + ": " + fmt(day.hits) + " (" + sign + diff + "% vs rata-rata)";
      };
      col.addEventListener("pointerenter", describe);
      col.addEventListener("focus", describe);
      col.addEventListener("blur", () => { if (hoverInfo) hoverInfo.textContent = ""; });
      chart.appendChild(col);

      const lab = document.createElement("span");
      if (isToday) lab.className = "today";
      lab.textContent = day.label;
      labels.appendChild(lab);
    });

    const chartTotal = $("chartTotal");
    if (chartTotal) chartTotal.textContent = fmt(total) + " perintah";

    chart.querySelectorAll(".bar-col").forEach((col, i, all) => {
      col.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = all[(i + 1) % all.length];
        if (e.key === "ArrowLeft") next = all[(i - 1 + all.length) % all.length];
        if (e.key === "Home") next = all[0];
        if (e.key === "End") next = all[all.length - 1];
        if (!next) return;
        e.preventDefault();
        next.focus();
      });
    });

    if (quiet) chart.classList.add("in");
  }

  let ranksShown = false;

  function renderRanks(top) {
    const rank = $("rankList");
    if (!rank || !Array.isArray(top) || !top.length) return;
    const max = Math.max.apply(null, top.map((f) => f.hits).concat(1));
    const animate = !reduceMotion.matches;
    ranksShown = false;
    rank.innerHTML = "";
    top.forEach((f) => {
      const pct = Math.round((f.hits / max) * 100);
      const row = document.createElement("div");
      row.className = "rank-row";
      row.innerHTML =
        '<span class="rank-name"></span>' +
        '<span class="rank-hits num">' + fmt(f.hits) + "x</span>" +
        '<span class="rank-track"><span class="rank-fill" style="width:' + (canAnimate ? pct : animate ? 0 : pct) + '%" data-w="' + pct + '"></span></span>';
      row.querySelector(".rank-name").textContent = f.label;
      const fill = row.querySelector(".rank-fill");
      if (canAnimate) gsap.set(fill, { scaleX: 0, transformOrigin: "left center" });
      rank.appendChild(row);
    });
  }

  function animateRanks() {
    if (ranksShown) return;
    const fills = Array.from(document.querySelectorAll(".rank-fill"));
    if (!fills.length) return;
    ranksShown = true;
    if (canAnimate) {
      gsap.to(fills, {
        scaleX: 1,
        duration: 0.9,
        stagger: 0.07,
        ease: "power3.out",
        overwrite: true
      });
      return;
    }
    fills.forEach((fill, i) => {
      fill.style.transitionDelay = reduceMotion.matches ? "0ms" : i * 70 + "ms";
      fill.style.width = fill.dataset.w + "%";
    });
  }

  function renderStats(d) {
    if (!d) return;
    statsData = d;
    stopTweens();

    setStat($("stTotal"), fmt(d.total_hits));
    setStat($("stUsers"), fmt(d.users));
    setStat($("stToday"), fmt(d.hits_today));
    setStat($("stSuccess"), fmtPct(d.success_pct));

    const activeGroupsEl = $("stActiveGroups");
    if (activeGroupsEl) {
      setStat(activeGroupsEl, typeof d.active_groups === "number" ? fmt(d.active_groups) : "—");
    }
    const activeGroupsSub = $("stActiveGroupsSub");
    if (activeGroupsSub) {
      activeGroupsSub.textContent = typeof d.active_groups === "number"
        ? "bot masih di dalam grup"
        : "belum tersedia";
    }

    if (typeof d.features === "number") {
      const feat = $("heroFeatCount");
      if (feat) feat.textContent = fmt(d.features);
      const fitur = $("fiturCount");
      if (fitur) fitur.textContent = fmt(d.features);
      const fiturSub = $("fiturCountSub");
      if (fiturSub) fiturSub.textContent = fmt(d.features);
    }

    if (d.updated_at) {
      const t = new Date(d.updated_at);
      const label =
        t.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) +
        ", " +
        t.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".") +
        " WIB";
      const updated = $("updatedLabel");
      if (updated) updated.textContent = "Data per " + label;
    }

    renderChart(d.daily);
    renderRanks(d.top_features);
    if (canAnimate) {
      if (isInView($("rankList"))) animateRanks();
    } else {
      requestAnimationFrame(animateRanks);
    }

    const region = $("statsRegion");
    if (region) region.setAttribute("aria-busy", "false");

    const err = $("statsError");
    if (err) err.classList.remove("show");

    if (currentSim === "default") playSim("default");
    if (useScroll) ScrollTrigger.refresh();

    if (isInView($("statistik"))) {
      runCountUp();
      animateRanks();
    }
  }

  function isInView(el) {
    if (!el) return false;
    return el.getBoundingClientRect().top < window.innerHeight * 0.9;
  }

  function showStatsError() {
    const region = $("statsRegion");
    if (region) region.setAttribute("aria-busy", "false");
    valueEls().forEach((el) => {
      el.textContent = "—";
    });
    const updated = $("updatedLabel");
    if (updated) updated.textContent = "Data belum tersedia";
    const block = $("chartBlock");
    if (block) block.hidden = true;
    const err = $("statsError");
    if (err) err.classList.add("show");
  }

  let statRequest = null;

  function loadStats() {
    if (statRequest) statRequest.abort();
    statRequest = typeof AbortController !== "undefined" ? new AbortController() : null;
    const err = $("statsError");
    if (err) err.classList.remove("show");

    fetch("./stats.json", { cache: "no-store", signal: statRequest ? statRequest.signal : undefined })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("stats.json " + r.status))))
      .then((d) => renderStats(d))
      .catch((e) => {
        if (e && e.name === "AbortError") return;
        showStatsError();
      });
  }

  const retryBtn = $("statsRetry");
  if (retryBtn) retryBtn.addEventListener("click", loadStats);

  /* ---------- feature catalog (all 303 commands from bot) ---------- */

  const featSearch = $("featSearch");
  const catalog = $("featureCatalog");
  const catCount = $("catCount");
  const pills = Array.from(document.querySelectorAll("#filterPills .filter-pill"));
  let activeFilter = "all";
  let allFeatures = [];

  const CATEGORY_LABELS = {
    rpg: "RPG Tempest",
    group: "Grup & admin",
    game: "Game",
    downloader: "Downloader",
    maker: "Maker & stiker",
    convert: "Convert dokumen",
    islami: "Islami",
    tools: "Tools",
    general: "General",
    fun: "Fun",
    owner: "Owner",
  };
  const CATEGORY_ORDER = [
    "rpg", "group", "game", "downloader", "maker", "convert",
    "islami", "tools", "general", "fun", "owner",
  ];

  function featureCard(f) {
    const row = document.createElement("div");
    row.className = "feature-row";
    const line = document.createElement("div");
    line.className = "feature-cmd-line";
    const cmd = document.createElement("code");
    cmd.className = "feature-cmd";
    cmd.textContent = "." + f.name;
    line.appendChild(cmd);
    const badges = [];
    if (Number(f.limit) > 0) badges.push("Ⓛ" + f.limit);
    if (f.premium) badges.push("Ⓟ");
    if (badges.length) {
      const badge = document.createElement("span");
      badge.className = "feature-badge mono";
      badge.textContent = badges.join(" · ");
      line.appendChild(badge);
    }
    row.appendChild(line);
    if (f.description) {
      const desc = document.createElement("p");
      desc.className = "feature-desc";
      desc.textContent = f.description;
      row.appendChild(desc);
    }
    return row;
  }

  function applyFeatureFilter() {
    if (!catalog) return;
    const q = (featSearch ? featSearch.value : "").trim().toLowerCase();
    const matches = allFeatures.filter((f) => {
      const catOk = activeFilter === "all" || f.category === activeFilter;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${f.name} ${f.description || ""} ${CATEGORY_LABELS[f.category] || f.category}`.toLowerCase();
      return hay.includes(q);
    });

    catalog.innerHTML = "";
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "catalog-empty";
      empty.textContent = "Tidak ada fitur yang cocok. Coba kata lain atau pilih Semua.";
      catalog.appendChild(empty);
    } else {
      const byCat = new Map();
      for (const f of matches) {
        if (!byCat.has(f.category)) byCat.set(f.category, []);
        byCat.get(f.category).push(f);
      }
      const order = CATEGORY_ORDER.filter((c) => byCat.has(c))
        .concat(Array.from(byCat.keys()).filter((c) => !CATEGORY_ORDER.includes(c)));
      for (const cat of order) {
        const items = byCat.get(cat);
        const group = document.createElement("section");
        group.className = "feature-group";
        const head = document.createElement("div");
        head.className = "feature-group-head";
        const title = document.createElement("h3");
        title.textContent = CATEGORY_LABELS[cat] || cat;
        const count = document.createElement("span");
        count.className = "mono";
        count.textContent = items.length + " perintah";
        head.append(title, count);
        const list = document.createElement("div");
        list.className = "feature-list";
        items.forEach((f, idx) => {
          const row = featureCard(f);
          row.style.setProperty("--i", String(Math.min(idx, 18)));
          list.appendChild(row);
        });
        group.append(head, list);
        catalog.appendChild(group);
      }
    }

    if (catCount) {
      catCount.textContent =
        matches.length === allFeatures.length
          ? allFeatures.length + " fitur"
          : matches.length + " dari " + allFeatures.length + " fitur";
    }
    if (useScroll) ScrollTrigger.refresh();
  }

  function loadFeatureCatalog() {
    if (!catalog) return;
    fetch("./features.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("features.json " + r.status))))
      .then((data) => {
        allFeatures = Array.isArray(data) ? data : [];
        applyFeatureFilter();
      })
      .catch(() => {
        catalog.innerHTML = '<p class="catalog-empty">Daftar fitur belum bisa dimuat.</p>';
      });
  }

  pills.forEach((btn) => {
    btn.addEventListener("click", () => {
      pills.forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      activeFilter = btn.dataset.filter;
      applyFeatureFilter();
    });
  });

  if (featSearch) featSearch.addEventListener("input", applyFeatureFilter);

  /* ---------- header, progress, dock, scroll spy ---------- */

  const header = document.querySelector("header");
  const progressBar = $("scrollProgress");
  const dock = $("quickDock");
  const navLinks = Array.from(document.querySelectorAll("header nav a[href^='#']"));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  let scrollQueued = false;

  function onScroll() {
    scrollQueued = false;
    const y = window.scrollY;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (dock) dock.classList.toggle("show", y > 420);
    if (progressBar) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0;
      progressBar.style.transform = "scaleX(" + pct.toFixed(4) + ")";
    }
    let currentId = "";
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= 150) currentId = sections[i].id;
    }
    navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + currentId));
  }

  addEventListener(
    "scroll",
    () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(onScroll);
    },
    { passive: true }
  );

  const backTop = $("backTop");
  if (backTop) {
    backTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  }

  /* ---------- mobile menu ---------- */

  const menuBtn = $("menuBtn");
  const mobileNav = $("mobileNav");

  function setMenu(open) {
    if (!mobileNav || !menuBtn) return;
    mobileNav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", () => setMenu(!mobileNav.classList.contains("open")));
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------- pointer tilt on the hero phone (desktop, motion allowed) ---------- */

  const phone = $("heroPhone");
  if (phone && window.matchMedia("(pointer: fine)").matches) {
    let frame = 0;
    let nextX = "0";
    let nextY = "0";
    phone.addEventListener("pointermove", (e) => {
      if (reduceMotion.matches) return;
      const r = phone.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      nextX = (-py * 4).toFixed(2);
      nextY = (px * 4).toFixed(2);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        phone.style.transform = "perspective(950px) rotateX(" + nextX + "deg) rotateY(" + nextY + "deg)";
      });
    });
    phone.addEventListener("pointerleave", () => {
      phone.style.transform = "";
    });
  }

  /* ---------- pointer spotlight on cards ---------- */

  document.querySelectorAll(".price-card, .stats-in").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      if (reduceMotion.matches) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", Math.round(e.clientX - r.left) + "px");
      el.style.setProperty("--my", Math.round(e.clientY - r.top) + "px");
    });
  });

  /* ---------- copy buttons ---------- */

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    let resetTimer = 0;
    const origText = btn.dataset.label || btn.textContent;
    btn.addEventListener("click", async () => {
      const val = btn.dataset.copy;
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(val);
          ok = true;
        }
      } catch (e) { /* fall through to manual */ }
      if (ok) {
        showToast("Disalin: " + val);
        if (btn.dataset.label) {
          btn.textContent = "Tersalin";
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            btn.textContent = origText;
          }, 1600);
        }
      } else {
        showToast("Salin manual: " + val);
      }
    });
  });

  /* ---------- reveal + observers ---------- */

  const statsSection = $("statistik");
  const chart = $("chart");
  const rankList = $("rankList");

  if (useScroll) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.batch(".reveal", {
      start: "top 88%",
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power2.out",
          onComplete: () => batch.forEach((el) => el.classList.add("in"))
        });
      }
    });

    if (statsSection) {
      ScrollTrigger.create({
        trigger: statsSection,
        start: "top 85%",
        once: true,
        onEnter: runCountUp
      });
    }
    if (chart) {
      ScrollTrigger.create({
        trigger: chart,
        start: "top 90%",
        once: true,
        onEnter: () => chart.classList.add("in")
      });
    }
    if (rankList) {
      ScrollTrigger.create({
        trigger: rankList,
        start: "top 90%",
        once: true,
        onEnter: animateRanks
      });
    }
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("in");
          io.unobserve(en.target);
          if (en.target === statsSection) runCountUp();
          if (en.target === chart) chart.classList.add("in");
          if (en.target === rankList) animateRanks();
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px 64px 0px" }
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
    [statsSection, chart, rankList].forEach((el) => {
      if (el) io.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
    if (chart) chart.classList.add("in");
    animateRanks();
  }

  if (useScroll) {
    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
  }

  /* ---------- hero, mascot and press feedback ---------- */

  /* ---------- motion extras (GSAP only, skipped on reduced motion) ---------- */

  function initExtras() {
    if (!canAnimate) return;

    const slime = document.querySelector(".slime-hero");
    if (slime) {
      gsap.to(slime, {
        rotate: 2.4,
        y: 4,
        duration: 3.4,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut"
      });
    }

    document.querySelectorAll(".status-dot").forEach((dot) => {
      gsap.fromTo(
        dot,
        { scale: 0.8 },
        { scale: 1.15, duration: 1.1, yoyo: true, repeat: -1, ease: "sine.inOut" }
      );
    });

    const stats = $("statistik");
    if (stats && useScroll) {
      gsap.from(stats, {
        rotateX: 2.2,
        opacity: 0,
        duration: 0.8,
        ease: "power2.out",
        scrollTrigger: { trigger: stats, start: "top 82%", once: true }
      });
    }

    const cards = document.querySelectorAll(".price-card");
    if (cards.length && useScroll) {
      gsap.from(cards, {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: ".price-split", start: "top 82%", once: true }
      });
    }

    const steps = document.querySelectorAll(".step");
    if (steps.length && useScroll) {
      gsap.from(steps, {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.09,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: ".steps", start: "top 85%", once: true }
      });
    }

    const band = document.querySelector(".cta-band");
    if (band && useScroll) {
      gsap.from(band, {
        y: 24,
        opacity: 0,
        duration: 0.75,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: band, start: "top 85%", once: true }
      });
    }
  }

  function initMotion() {
    if (!canAnimate) return;

    const rise = document.querySelector(".hero .rise");
    const visual = document.querySelector(".hero-visual");
    if (rise) {
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro.from(rise.children, {
        opacity: 0,
        y: 14,
        duration: 0.7,
        stagger: 0.08,
        clearProps: "opacity,transform"
      });
      if (visual) {
        intro.from(
          visual,
          { opacity: 0, y: 18, duration: 0.8, clearProps: "opacity,transform" },
          0.14
        );
      }
    }

    document.querySelectorAll(".btn").forEach((btn) => {
      const press = () =>
        gsap.to(btn, { scale: 0.96, duration: 0.12, ease: "power2.out", overwrite: "auto" });
      const release = () =>
        gsap.to(btn, {
          scale: 1,
          duration: 0.24,
          ease: "back.out(2.2)",
          overwrite: "auto",
          clearProps: "transform"
        });
      btn.addEventListener("pointerdown", press);
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("pointercancel", release);
    });
  }

  /* ---------- boot ---------- */

  if (GROUP_LINK) {
    const groupLink = $("groupLink");
    if (groupLink) {
      groupLink.href = GROUP_LINK;
      groupLink.textContent = "Gabung grup resmi";
    }
  }

  initMotion();
  initExtras();
  playSim("default");
  loadStats();
  loadFeatureCatalog();
})();
