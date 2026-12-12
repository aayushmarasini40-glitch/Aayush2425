(() => {
  "use strict";

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  /* ---------- INTRO ---------- */
  const intro = $("#intro");
  const entranceVideo = $("#entranceVideo");
  const mainSite = $("#mainSite");
  const startButton = $("#startButton");

  entranceVideo?.play().catch(() => {});

  function enterPortfolio() {
    if (!intro || intro.classList.contains("exit")) return;

    intro.classList.add("exit");
    mainSite?.classList.remove("hidden");
    document.body.style.overflow = "";

    setTimeout(() => {
      intro.remove();
      entranceVideo?.pause();
      revealVisibleNow();
    }, 850);
  }

  $("#enterButton")?.addEventListener("click", enterPortfolio);
  $("#skipButton")?.addEventListener("click", enterPortfolio);

  startButton?.addEventListener("click", async () => {
    if (!entranceVideo) return;

    try {
      if (entranceVideo.muted) {
        entranceVideo.muted = false;
        entranceVideo.volume = 0.65;
        await entranceVideo.play();
        startButton.textContent = "Sound on · tap to mute";
      } else {
        entranceVideo.muted = true;
        startButton.textContent = "Sound off · tap for sound";
      }
    } catch {
      startButton.textContent = "Sound unavailable";
    }
  });


  /* ---------- MOBILE NAVIGATION ---------- */
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");

  function setMenu(open) {
    navLinks?.classList.toggle("open", open);
    if (!menuToggle) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    menuToggle.textContent = open ? "✕" : "☰";
  }

  menuToggle?.addEventListener("click", () => {
    setMenu(!navLinks.classList.contains("open"));
  });

  $$("#navLinks a").forEach(link => {
    link.addEventListener("click", () => setMenu(false));
  });


  /* ---------- TYPING ANIMATION ---------- */
  const typingText = $("#typingText");
  const words = ["Student", "Web Designer", "Creative Learner", "Future Developer"];

  let wordIndex = 0;
  let letterIndex = 0;
  let deleting = false;

  function typeWords() {
    if (!typingText) return;

    const word = words[wordIndex];
    typingText.textContent = word.slice(0, letterIndex);

    if (!deleting) {
      letterIndex++;
      if (letterIndex > word.length) {
        deleting = true;
        setTimeout(typeWords, 1250);
        return;
      }
    } else {
      letterIndex--;
      if (letterIndex < 0) {
        deleting = false;
        letterIndex = 0;
        wordIndex = (wordIndex + 1) % words.length;
      }
    }

    setTimeout(typeWords, deleting ? 42 : 85);
  }

  if (!reduceMotion) typeWords();


  /* ---------- SCROLL REVEAL ---------- */
  function revealVisibleNow() {
    $$(".reveal").forEach(element => {
      if (element.getBoundingClientRect().top < window.innerHeight * 0.92) {
        element.classList.add("visible");
      }
    });
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    $$(".reveal").forEach(element => revealObserver.observe(element));
  } else {
    $$(".reveal").forEach(element => element.classList.add("visible"));
  }


  /* ---------- SCROLL EFFECTS (progress bar, parallax, active nav) ---------- */
  const progressBar = $(".scroll-progress");
  let scrollTicking = false;

  function updateScrollEffects() {
    const y = window.scrollY;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;

    if (progressBar) {
      progressBar.style.width = `${scrollable > 0 ? (y / scrollable) * 100 : 0}%`;
    }

    scrollTicking = false;
  }

  window.addEventListener("scroll", () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollEffects);
    }
  }, { passive: true });

  updateScrollEffects();

  const navItems = $$("#navLinks a");

  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        navItems.forEach(link => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("active", active);

          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });

    $$("main section[id]").forEach(section => sectionObserver.observe(section));
  }


  /* ---------- CONTACT FORM ---------- */
  const contactForm = $("#contactForm");
  const formStatus = $("#formStatus");

  contactForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const button = $("button[type='submit']", contactForm);
    const accessKey = $("input[name='access_key']", contactForm)?.value.trim();

    if (!accessKey || accessKey === "YOUR_WEB3FORMS_ACCESS_KEY") {
      formStatus.textContent =
        "Contact form is not set up yet. Please email me directly.";
      return;
    }

    button.disabled = true;
    button.textContent = "Sending…";
    formStatus.textContent = "";

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: new FormData(contactForm),
        headers: { Accept: "application/json" }
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Message could not be sent.");
      }

      contactForm.reset();
      formStatus.textContent = "Message sent successfully. Thank you!";
    } catch (error) {
      formStatus.textContent = error.message || "Something went wrong. Please try again.";
    } finally {
      button.disabled = false;
      button.innerHTML = "Send message <span>↗</span>";
    }
  });




  /* ---------- THEME COLORS ---------- */
  const THEMES = {
    blue: ["#7aa2f7", "rgba(122,162,247,.12)"],
    green: ["#4ade80", "rgba(74,222,128,.12)"],
    orange: ["#fb923c", "rgba(251,146,60,.12)"],
    purple: ["#c084fc", "rgba(192,132,252,.12)"]
  };
  let accent = THEMES.blue[0];

  function setTheme(name) {
    const theme = THEMES[name];
    if (!theme) return false;

    accent = theme[0];
    document.documentElement.style.setProperty("--accent", theme[0]);
    document.documentElement.style.setProperty("--accent-soft", theme[1]);
    $$(".theme-dock button").forEach(b => b.classList.toggle("active", b.dataset.theme === name));

    try { localStorage.setItem("theme", name); } catch {}
    return true;
  }

  $$(".theme-dock button").forEach(b => b.addEventListener("click", () => setTheme(b.dataset.theme)));

  let savedTheme = "blue";
  try { savedTheme = localStorage.getItem("theme") || "blue"; } catch {}
  setTheme(savedTheme in THEMES ? savedTheme : "blue");


  /* ---------- CONFETTI ---------- */
  function confetti() {
    if (reduceMotion) return;

    const c = document.createElement("canvas");
    c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:12000";
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);

    const g = c.getContext("2d");
    const colors = [accent, "#f0a36b", "#c4b5fd", "#e6e9ef", "#3fb950"];

    const pieces = Array.from({ length: 110 }, () => ({
      x: c.width / 2, y: c.height * 0.6,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      s: Math.random() * 6 + 3, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;

    (function loop() {
      g.clearRect(0, 0, c.width, c.height);

      pieces.forEach(p => {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.color;
        g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
        g.restore();
      });

      if (++frame < 140) requestAnimationFrame(loop);
      else c.remove();
    })();
  }

  // Konami code easter egg
  const konami = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  let konamiIndex = 0;

  document.addEventListener("keydown", event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    konamiIndex = key === konami[konamiIndex] ? konamiIndex + 1 : (key === konami[0] ? 1 : 0);

    if (konamiIndex === konami.length) {
      konamiIndex = 0;
      confetti();
      showToast("Konami code unlocked! 🎮");
    }
  });


  /* ---------- CARD SPOTLIGHT ---------- */
  if (finePointer) {
    document.addEventListener("mousemove", event => {
      const card = event.target.closest?.(".glass-card, .project-card");
      if (!card) return;

      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      card.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }, { passive: true });
  }


  /* ---------- COUNT-UP NUMBERS ---------- */
  $$("[data-count]").forEach(el => {
    const target = Number(el.dataset.count);

    if (!("IntersectionObserver" in window) || reduceMotion) {
      el.textContent = target;
      return;
    }

    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();

      const start = performance.now();

      (function tick(now) {
        const p = Math.min((now - start) / 1200, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    }, { threshold: 0.6 });

    io.observe(el);
  });


  /* ---------- HERO CONSTELLATION (pauses when off-screen) ---------- */
  const heroCanvas = $("#heroCanvas");
  const heroSection = $("#home");

  if (heroCanvas && heroSection && !reduceMotion && window.innerWidth > 700) {
    const g = heroCanvas.getContext("2d");
    let W = 0, H = 0, dots = [], running = false;
    const mouse = { x: -999, y: -999 };

    function resizeHero() {
      const rect = heroCanvas.getBoundingClientRect();
      W = heroCanvas.width = Math.floor(rect.width);
      H = heroCanvas.height = Math.floor(rect.height);

      const count = Math.min(60, Math.floor((W * H) / 16000));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35
      }));
    }

    function drawHero() {
      if (!running) return;

      g.clearRect(0, 0, W, H);
      g.fillStyle = accent;
      g.strokeStyle = accent;

      dots.forEach((p, i) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;

        g.globalAlpha = 0.8;
        g.beginPath();
        g.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        g.fill();

        for (let k = i + 1; k < dots.length; k++) {
          const q = dots[k];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 120) {
            g.globalAlpha = (1 - d / 120) * 0.35;
            g.beginPath();
            g.moveTo(p.x, p.y);
            g.lineTo(q.x, q.y);
            g.stroke();
          }
        }

        const md = Math.hypot(p.x - mouse.x, p.y - mouse.y);
        if (md < 150) {
          g.globalAlpha = (1 - md / 150) * 0.6;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(mouse.x, mouse.y);
          g.stroke();
        }
      });

      requestAnimationFrame(drawHero);
    }

    function setRunning(on) {
      if (on && !running && !document.hidden) {
        running = true;
        requestAnimationFrame(drawHero);
      } else if (!on) {
        running = false;
      }
    }

    heroSection.addEventListener("mousemove", event => {
      const rect = heroCanvas.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    }, { passive: true });

    heroSection.addEventListener("mouseleave", () => { mouse.x = mouse.y = -999; });

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resizeHero, 200);
    });

    document.addEventListener("visibilitychange", () => setRunning(!document.hidden));

    new IntersectionObserver(([entry]) => setRunning(entry.isIntersecting)).observe(heroSection);

    // wait for the site to appear (intro hides it) before measuring
    const waitForSite = setInterval(() => {
      if (heroCanvas.getBoundingClientRect().width > 0) {
        clearInterval(waitForSite);
        resizeHero();
      }
    }, 300);
  }


  /* ---------- TERMINAL ---------- */
  const termBody = $("#termBody");
  const termForm = $("#termForm");
  const termInput = $("#termInput");

  if (termBody && termForm && termInput) {
    const history = [];
    let historyIndex = 0;

    const bar = pct => "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
    const jokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs.",
      "There are 10 kinds of people: those who understand binary and those who don't.",
      "A SQL query walks into a bar, sees two tables and asks: can I join you?",
      "I would tell you a UDP joke, but you might not get it."
    ];

    function print(text, cls = "") {
      const line = document.createElement("div");
      if (cls) line.className = cls;
      line.textContent = text;
      termBody.appendChild(line);
      termBody.scrollTop = termBody.scrollHeight;
    }

    const commands = {
      help: () => [
        "Available commands:",
        "  about      who is Aayush",
        "  skills     what I'm learning",
        "  projects   things I'm building",
        "  contact    how to reach me",
        "  games      jump to the games",
        "  joke       a developer joke",
        "  theme X    blue | green | orange | purple",
        "  confetti   celebrate!",
        "  clear      clean the screen"
      ],
      about: () => [
        "Aayush Marasini — student, creative web designer, future developer.",
        "I love finding out how technology works and turning ideas into things people can use."
      ],
      whoami: () => ["a student who loves to explore."],
      skills: () => [
        `HTML        ${bar(78)} 78%`,
        `CSS         ${bar(68)} 68%`,
        `JavaScript  ${bar(48)} 48%`,
        `Creativity  ${bar(84)} 84%`
      ],
      projects: () => [
        "01  Personal Portfolio        HTML · CSS · JavaScript",
        "02  Creative Web Experiences  Design · Animation · UI",
        "03  Something new...         coming soon"
      ],
      contact: () => [
        "email      aayushmarasini40@gmail.com",
        "instagram  @aayushmarasini25"
      ],
      games: () => { $("#games")?.scrollIntoView({ behavior: "smooth" }); return ["Opening games..."]; },
      joke: () => [jokes[Math.floor(Math.random() * jokes.length)]],
      confetti: () => { confetti(); return ["🎉"]; },
      ls: () => ["about.txt  skills.txt  projects.txt  games/"],
      date: () => [new Date().toString()],
      sudo: () => ["Nice try. You don't have permission for that 😄"]
    };

    function run(raw) {
      const [name, ...args] = raw.trim().split(/\s+/);
      if (!name) return;

      print(raw, "cmd");

      if (name === "clear") { termBody.replaceChildren(); return; }

      if (name === "theme") {
        print(setTheme((args[0] || "").toLowerCase())
          ? `Theme set to ${args[0].toLowerCase()}.`
          : "Usage: theme blue | green | orange | purple", args[0] && !THEMES[args[0].toLowerCase()] ? "err" : "");
        return;
      }

      const command = commands[name.toLowerCase()];

      if (command) command().forEach(line => print(line));
      else print(`command not found: ${name}. Type "help".`, "err");
    }

    termForm.addEventListener("submit", event => {
      event.preventDefault();
      const value = termInput.value;
      if (value.trim()) { history.push(value); historyIndex = history.length; }
      run(value);
      termInput.value = "";
    });

    termInput.addEventListener("keydown", event => {
      if (event.key === "ArrowUp" && history.length) {
        event.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        termInput.value = history[historyIndex];
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        termInput.value = history[historyIndex] || "";
      }
    });

    $("#terminalBox")?.addEventListener("click", () => termInput.focus({ preventScroll: true }));

    print("Welcome to my terminal! Type \"help\" to see what you can do.");
  }


  /* ---------- AAYUSH AI CHAT ---------- */
  // To switch on the full AI brain, paste your Cloudflare Worker URL below (see worker.js).
  // Never put an API key in this file. Leave it empty to use demo mode.
  const AI_ENDPOINT = "";

  const aiFab = $("#aiFab");
  const aiPanel = $("#aiPanel");
  const aiLog = $("#aiLog");
  const aiForm = $("#aiForm");
  const aiInput = $("#aiInput");

  if (aiFab && aiPanel && aiLog && aiForm && aiInput) {
    const convo = [];
    const aiJokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
      "There are 10 kinds of people: those who understand binary and those who don't.",
      "Why was the JavaScript developer sad? Because he didn't Node how to Express himself."
    ];
    let aiBusy = false;
    let greeted = false;

    $("#aiStatus").textContent = AI_ENDPOINT ? "online · AI mode" : "online · demo mode";

    const has = (t, ...words) => words.some(w => t.includes(w));
    const go = id => () => $(id)?.scrollIntoView({ behavior: "smooth" });
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function localReply(raw) {
      const t = raw.toLowerCase().trim();

      // tiny calculator
      const expr = t.replace(/^(what is|what's|calculate|calc|solve)\s+/, "").replace(/[=?]+$/, "").trim();
      if (/^[\d\s+\-*/().%]+$/.test(expr) && /\d/.test(expr) && /[+\-*/%]/.test(expr)) {
        try {
          const v = Function(`"use strict";return (${expr})`)();
          if (Number.isFinite(v)) return { text: `${expr} = ${Math.round(v * 1e6) / 1e6}` };
        } catch {}
      }

      if (/^(hi|hello|hey|namaste|yo|hola|sup)\b/.test(t))
        return { text: "Namaste! 👋 I'm Aayush AI. Ask me about Aayush, his skills, projects, or the games on this site." };
      if (has(t, "thank")) return { text: "You're welcome! 😊" };
      if (/\b(bye|goodbye|see you)\b/.test(t)) return { text: "Bye! Come back anytime 👋" };
      if (has(t, "your name", "who are you", "what are you"))
        return { text: "I'm Aayush AI ✦ — the assistant of this portfolio. I know all about Aayush and this website!" };

      if (has(t, "skill", "html", "css", "javascript", "learn", "coding", "code"))
        return { text: "Aayush is learning:\n• HTML — building web pages (78%)\n• CSS — layouts and motion (68%)\n• JavaScript — making sites interactive (48%)\n• Creativity — turning ideas into experiences (84%)" };

      if (has(t, "project", "built", "made", "work"))
        return { text: "Aayush's projects:\n1. Personal Portfolio (this site!)\n2. Creative Web Experiences\n3. Something new — coming soon 👀", run: go("#projects") };

      if (has(t, "game", "play", "snake", "tic", "memory", "bored"))
        return { text: "Let's play! 🎮 There are three games: Snake, Tic-Tac-Toe (vs computer or a friend) and Memory. Taking you there...", run: go("#games") };

      if (has(t, "contact", "email", "mail", "instagram", "insta", "facebook", "hire", "reach", "message"))
        return { text: "You can reach Aayush at aayushmarasini40@gmail.com or on Instagram @aayushmarasini25. Taking you to the contact form...", run: go("#contact") };

      if (has(t, "school", "education", "study", "oxford"))
        return { text: "Aayush studies at Oxford School, and learns web development and design in his own time. 📚" };

      if (has(t, "joke", "funny", "laugh"))
        return { text: aiJokes[Math.floor(Math.random() * aiJokes.length)] };

      const color = ["blue", "green", "orange", "purple"].find(x => t.includes(x));
      if (color && has(t, "theme", "color", "colour", "change", "switch", "make"))
        return { text: `Done! The site is now ${color}. 🎨`, run: () => setTheme(color) };

      if (has(t, "terminal", "command"))
        return { text: "There's a working terminal on this site! Try typing help in it. 💻", run: go("#terminal") };

      if (has(t, "time", "date", "today"))
        return { text: `It's ${new Date().toLocaleString()} on your device. 🕒` };

      if (has(t, "confetti", "party", "celebrate"))
        return { text: "Party time! 🎉", run: () => confetti() };

      if (has(t, "help", "what can you do", "can you"))
        return { text: "I can tell you about Aayush, his skills and projects, take you to the games, tell jokes, solve maths (try 12*7), change the site color (try \"make it green\"), and show you how to contact him." };

      if (has(t, "aayush", "about", "who is", "him"))
        return { text: "Aayush Marasini is a student at Oxford School who loves technology, web design and creative ideas. He's learning web development and building projects like this portfolio. 🚀", run: go("#about") };

      return { text: "Hmm, I'm not sure about that one. I'm in demo mode, so I only know about Aayush and this website. Try asking about skills, projects, games, or say \"help\"! 😊" };
    }

    function addMsg(role, text) {
      const el = document.createElement("div");
      el.className = `ai-msg ${role}`;
      el.textContent = text;
      aiLog.appendChild(el);
      aiLog.scrollTop = aiLog.scrollHeight;
      return el;
    }

    async function send(text) {
      text = text.trim().slice(0, 300);
      if (!text || aiBusy) return;

      aiBusy = true;
      aiInput.value = "";
      addMsg("user", text);
      convo.push({ role: "user", content: text });

      const typing = addMsg("bot ai-typing", "");
      typing.innerHTML = "<span></span><span></span><span></span>";

      let reply;

      if (AI_ENDPOINT) {
        try {
          const res = await fetch(AI_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: convo.slice(-10) })
          });
          const data = await res.json();
          if (!res.ok || !data.reply) throw new Error("bad reply");
          reply = { text: data.reply };
        } catch {
          reply = localReply(text);
          reply.text += "\n\n(My AI brain is offline right now, so I answered in demo mode.)";
        }
      } else {
        await sleep(500 + Math.random() * 500);
        reply = localReply(text);
      }

      typing.remove();
      addMsg("bot", reply.text);
      convo.push({ role: "assistant", content: reply.text });
      aiBusy = false;

      if (reply.run) setTimeout(reply.run, 400);
    }

    function setPanel(open) {
      aiPanel.classList.toggle("open", open);
      aiFab.setAttribute("aria-expanded", String(open));

      if (open) {
        if (!greeted) {
          greeted = true;
          addMsg("bot", "Hi! I'm Aayush AI ✦\nAsk me about Aayush, his skills, projects, or tell me to open the games.");
        }
        setTimeout(() => aiInput.focus({ preventScroll: true }), 50);
      }
    }

    ["About Aayush", "His skills", "Projects", "Play a game", "Contact", "Tell me a joke"].forEach(label => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = label;
      chip.addEventListener("click", () => send(label));
      $("#aiChips").appendChild(chip);
    });

    aiFab.addEventListener("click", () => setPanel(!aiPanel.classList.contains("open")));
    $("#aiClose").addEventListener("click", () => setPanel(false));

    aiForm.addEventListener("submit", event => {
      event.preventDefault();
      send(aiInput.value);
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") setPanel(false);
    });
  }

  /* ---------- GAMES ---------- */
  let stopSnake = () => {};

  // Tabs
  $$(".game-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      $$(".game-tab").forEach(t => t.classList.toggle("active", t === tab));
      $$(".game-panel").forEach(p => p.classList.toggle("active", p.id === `game-${tab.dataset.game}`));
      stopSnake();
    });
  });

  // SNAKE
  const canvas = $("#snakeCanvas");

  if (canvas) {
    const ctx = canvas.getContext("2d");
    const N = 16, S = canvas.width / N;
    const scoreEl = $("#snakeScore"), bestEl = $("#snakeBest"), startBtn = $("#snakeStart");
    let snake, dir, nextDir, food, score, timer = null, best = 0;

    try { best = Number(localStorage.getItem("snakeBest")) || 0; } catch {}
    bestEl.textContent = best;

    function placeFood() {
      do {
        food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
      } while (snake.some(s => s.x === food.x && s.y === food.y));
    }

    function draw(message) {
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f0a36b";
      ctx.beginPath();
      ctx.arc(food.x * S + S / 2, food.y * S + S / 2, S / 2.6, 0, Math.PI * 2);
      ctx.fill();
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#dfe9ff" : accent;
        ctx.fillRect(s.x * S + 1, s.y * S + 1, S - 2, S - 2);
      });
      if (message) {
        ctx.fillStyle = "#0b0e14cc";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#e6e9ef";
        ctx.textAlign = "center";
        ctx.font = "700 26px Inter, sans-serif";
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);
      }
    }

    function reset() {
      snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      dir = nextDir = { x: 1, y: 0 };
      score = 0;
      scoreEl.textContent = 0;
      placeFood();
      draw();
    }

    function step() {
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N ||
          snake.some(s => s.x === head.x && s.y === head.y)) {
        stopSnake();
        if (score > best) {
          best = score;
          bestEl.textContent = best;
          try { localStorage.setItem("snakeBest", best); } catch {}
        }
        draw("Game over");
        startBtn.textContent = "Play again";
        return;
      }

      snake.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score++;
        scoreEl.textContent = score;
        if (score === 10) confetti();
        placeFood();
      } else {
        snake.pop();
      }
      draw();
    }

    stopSnake = () => { clearInterval(timer); timer = null; };

    function setDir(dx, dy) {
      if (dx === -dir.x && dy === -dir.y) return;
      nextDir = { x: dx, y: dy };
    }

    startBtn.addEventListener("click", () => {
      stopSnake();
      reset();
      timer = setInterval(step, 120);
      startBtn.textContent = "Restart";
    });

    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const keyMap = {
      ArrowUp: "up", w: "up", ArrowDown: "down", s: "down",
      ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right"
    };

    document.addEventListener("keydown", event => {
      const name = keyMap[event.key];
      if (!timer || !name) return;
      event.preventDefault();
      setDir(...dirs[name]);
    });

    $$(".dpad button").forEach(btn => {
      btn.addEventListener("click", () => {
        if (timer) setDir(...dirs[btn.dataset.dir]);
      });
    });

    reset();
  }

  // TIC-TAC-TOE (vs computer or vs a friend)
  const tttGrid = $("#tttGrid");

  if (tttGrid) {
    const status = $("#tttStatus");
    const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const scores = { X: 0, O: 0, draw: 0 };
    let board, over, turn = "X", mode = "cpu", busy = false, gameId = 0;

    const cells = Array.from({ length: 9 }, (_, i) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "ttt-cell";
      cell.setAttribute("aria-label", `Cell ${i + 1}`);
      cell.addEventListener("click", () => play(i));
      tttGrid.appendChild(cell);
      return cell;
    });

    const result = () => {
      for (const [a, b, c] of LINES) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
      }
      return board.every(Boolean) ? "draw" : null;
    };

    const findMove = player => {
      for (const line of LINES) {
        const mine = line.filter(i => board[i] === player).length;
        const empty = line.find(i => !board[i]);
        if (mine === 2 && empty !== undefined) return empty;
      }
      return -1;
    };

    const turnText = () => mode === "cpu" ? "Your turn — you are X" : `Player ${turn}'s turn`;

    function updateScores() {
      $("#tttXWins").textContent = scores.X;
      $("#tttOWins").textContent = scores.O;
      $("#tttDraws").textContent = scores.draw;
      $("#tttXLabel").textContent = mode === "cpu" ? "You (X)" : "Player X";
      $("#tttOLabel").textContent = mode === "cpu" ? "Computer (O)" : "Player O";
    }

    function render() {
      cells.forEach((cell, i) => {
        cell.textContent = board[i] || "";
        cell.className = "ttt-cell" + (board[i] ? ` ${board[i].toLowerCase()}` : "");
        cell.disabled = over || Boolean(board[i]);
      });
    }

    function finish() {
      const r = result();
      if (!r) return false;

      over = true;
      scores[r]++;
      updateScores();

      if (r === "draw") status.textContent = "It's a draw!";
      else if (mode === "human") status.textContent = `Player ${r} wins! 🎉`;
      else status.textContent = r === "X" ? "You win! 🎉" : "Computer wins!";

      if (r !== "draw" && (mode === "human" || r === "X")) confetti();

      render();
      return true;
    }

    function play(i) {
      if (over || busy || board[i]) return;

      // two players on the same screen
      if (mode === "human") {
        board[i] = turn;
        render();
        if (finish()) return;
        turn = turn === "X" ? "O" : "X";
        status.textContent = turnText();
        return;
      }

      // you (X) vs computer (O)
      board[i] = "X";
      render();
      if (finish()) return;

      busy = true;
      status.textContent = "Computer is thinking...";
      const id = gameId;

      setTimeout(() => {
        if (id !== gameId) return;

        let move = findMove("O");
        if (move < 0) move = findMove("X");
        if (move < 0 && !board[4]) move = 4;
        if (move < 0) {
          const options = [0, 2, 6, 8, 1, 3, 5, 7].filter(n => !board[n]);
          move = options[Math.floor(Math.random() * options.length)];
        }

        board[move] = "O";
        busy = false;
        render();
        if (!finish()) status.textContent = turnText();
      }, 350);
    }

    function resetTTT() {
      gameId++;
      board = Array(9).fill("");
      over = false;
      busy = false;
      turn = "X";
      status.textContent = turnText();
      render();
    }

    $$(".mode-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        $$(".mode-btn").forEach(b => b.classList.toggle("active", b === btn));
        scores.X = scores.O = scores.draw = 0;
        updateScores();
        resetTTT();
      });
    });

    $("#tttReset").addEventListener("click", resetTTT);
    updateScores();
    resetTTT();
  }

  // MEMORY MATCH
  const memGrid = $("#memGrid");

  if (memGrid) {
    const movesEl = $("#memMoves"), pairsEl = $("#memPairs"), memStatus = $("#memStatus");
    const symbols = ["◆", "●", "▲", "■", "★", "♥"];
    let flipped, lock, moves, pairs;

    function setupMemory() {
      const deck = [...symbols, ...symbols];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }

      flipped = [];
      lock = false;
      moves = 0;
      pairs = 0;
      movesEl.textContent = 0;
      pairsEl.textContent = 0;
      memStatus.textContent = "";
      memGrid.replaceChildren();

      deck.forEach(symbol => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "mem-card";
        card.textContent = symbol;
        card.setAttribute("aria-label", "Memory card");
        card.addEventListener("click", () => flip(card));
        memGrid.appendChild(card);
      });
    }

    function flip(card) {
      if (lock || card.classList.contains("flip") || card.classList.contains("done")) return;

      card.classList.add("flip");
      flipped.push(card);

      if (flipped.length < 2) return;

      moves++;
      movesEl.textContent = moves;
      const [a, b] = flipped;

      if (a.textContent === b.textContent) {
        [a, b].forEach(c => c.classList.replace("flip", "done"));
        flipped = [];
        pairs++;
        pairsEl.textContent = pairs;
        if (pairs === symbols.length) {
          memStatus.textContent = `You won in ${moves} moves! 🎉`;
          confetti();
        }
      } else {
        lock = true;
        setTimeout(() => {
          [a, b].forEach(c => c.classList.remove("flip"));
          flipped = [];
          lock = false;
        }, 700);
      }
    }

    $("#memReset").addEventListener("click", setupMemory);
    setupMemory();
  }


  /* ---------- FOOTER YEAR ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();


  /* ---------- TOAST ---------- */
  const toast = document.createElement("div");
  toast.className = "site-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);

  let toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }


  /* ---------- COMMAND MENU (Ctrl + K) ---------- */
  const commandOverlay = document.createElement("div");
  commandOverlay.className = "command-overlay";
  commandOverlay.innerHTML = `
    <div class="command-panel" role="dialog" aria-modal="true" aria-label="Website navigation">
      <input class="command-search" type="search"
             placeholder="Search sections..." aria-label="Search website sections">
      <div class="command-list">
        <button class="command-item" data-target="#home"><span>Home</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#about"><span>About me</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#skills"><span>Skills</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#projects"><span>Projects</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#games"><span>Games</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#terminal"><span>Terminal</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#education"><span>Journey</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#contact"><span>Contact</span><span>Go to section ↗</span></button>
      </div>
      <p class="command-hint">Press ESC to close · Ctrl + K to open</p>
    </div>
  `;
  document.body.appendChild(commandOverlay);

  const searchInput = $(".command-search", commandOverlay);
  const commandItems = $$(".command-item", commandOverlay);

  function openCommandMenu() {
    commandOverlay.classList.add("open");
    searchInput.value = "";
    commandItems.forEach(item => (item.hidden = false));
    setTimeout(() => searchInput.focus(), 100);
  }

  function closeCommandMenu() {
    commandOverlay.classList.remove("open");
  }

  const navbar = $(".navbar");

  if (navbar && !$(".command-trigger", navbar)) {
    const commandButton = document.createElement("button");
    commandButton.className = "command-trigger";
    commandButton.type = "button";
    commandButton.innerHTML = "⌕ Search <kbd>Ctrl K</kbd>";
    commandButton.addEventListener("click", openCommandMenu);

    const navCta = $(".nav-cta", navbar);
    navbar.insertBefore(commandButton, navCta);
  }

  commandItems.forEach(item => {
    item.addEventListener("click", () => {
      const target = $(item.dataset.target);
      closeCommandMenu();
      target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.toLowerCase();
    commandItems.forEach(item => {
      item.hidden = !item.textContent.toLowerCase().includes(query);
    });
  });

  commandOverlay.addEventListener("click", event => {
    if (event.target === commandOverlay) closeCommandMenu();
  });


  /* ---------- PROJECT DETAIL POPUP ---------- */
  const projectOverlay = document.createElement("div");
  projectOverlay.className = "project-overlay";
  projectOverlay.innerHTML = `
    <article class="project-dialog" role="dialog" aria-modal="true"
             aria-labelledby="projectDialogTitle">
      <div class="dialog-top">
        <span class="dialog-label">PROJECT DETAILS</span>
        <button class="dialog-close" type="button" aria-label="Close project details">×</button>
      </div>
      <h2 id="projectDialogTitle"></h2>
      <p class="dialog-description"></p>
      <div class="dialog-tags"></div>
    </article>
  `;
  document.body.appendChild(projectOverlay);

  const projectTitle = $("#projectDialogTitle", projectOverlay);
  const projectDescription = $(".dialog-description", projectOverlay);
  const projectTags = $(".dialog-tags", projectOverlay);
  const dialogClose = $(".dialog-close", projectOverlay);

  function openProjectModal(card) {
    const title = $("h3", card);
    const description = $(".project-main p", card);

    projectTitle.textContent = title
      ? title.innerText.replace(/\s+/g, " ").trim()
      : "Project";

    projectDescription.textContent = description
      ? description.textContent.trim()
      : "More details coming soon.";

    projectTags.replaceChildren();

    $$(".project-tags span", card).forEach(tag => {
      const span = document.createElement("span");
      span.textContent = tag.textContent;
      projectTags.appendChild(span);
    });

    projectOverlay.classList.add("open");
    dialogClose.focus();
  }

  function closeProjectModal() {
    projectOverlay.classList.remove("open");
  }

  $$(".project-card").forEach(card => {
    const button = document.createElement("button");
    button.className = "project-details-button";
    button.type = "button";
    button.textContent = "View project details ↗";
    button.addEventListener("click", () => openProjectModal(card));

    $(".project-main > div", card)?.appendChild(button);
  });

  dialogClose.addEventListener("click", closeProjectModal);

  projectOverlay.addEventListener("click", event => {
    if (event.target === projectOverlay) closeProjectModal();
  });


  /* ---------- KEYBOARD SHORTCUTS ---------- */
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openCommandMenu();
    }

    if (event.key === "Escape") {
      closeCommandMenu();
      closeProjectModal();
    }
  });


  /* ---------- COPY EMAIL ---------- */
  const email = "aayushmarasini40@gmail.com";
  const contactLinks = $(".contact-links");

  if (contactLinks) {
    const copyButton = document.createElement("button");
    copyButton.className = "copy-email-btn";
    copyButton.type = "button";
    copyButton.textContent = "Copy email address ↗";

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
        showToast("Email address copied!");
      } catch {
        showToast("Please copy the email: " + email);
      }
    });

    contactLinks.appendChild(copyButton);
  }
})();