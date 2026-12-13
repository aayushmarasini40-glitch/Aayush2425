(() => {
  "use strict";

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // low-power / data-saver devices get a lighter version of the site
  const netInfo = navigator.connection;
  const lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
                   (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
                   Boolean(netInfo && netInfo.saveData);
  if (lowPower) document.documentElement.classList.add("lite");


  /* ---------- INTRO ---------- */
  const intro = $("#intro");
  const entranceVideo = $("#entranceVideo");
  const mainSite = $("#mainSite");
  const startButton = $("#startButton");

  if (entranceVideo) {
    const dropVideo = () => {
      entranceVideo.remove();
      startButton?.setAttribute("hidden", "");
    };
    const slowNet = netInfo && (netInfo.saveData || /(^|-)2g$/.test(netInfo.effectiveType || ""));

    if (slowNet) {
      dropVideo(); // saves data on slow connections
    } else {
      entranceVideo.addEventListener("error", dropVideo, true); // missing/broken video file
      entranceVideo.play().catch(() => {});
    }
  }

  function enterPortfolio() {
    if (!intro || intro.classList.contains("exit")) return;

    intro.classList.add("exit");
    mainSite?.classList.remove("hidden");
    document.body.style.overflow = "";

    setTimeout(() => {
      intro.remove();
      entranceVideo?.pause();
      revealVisibleNow();
      $("#home")?.focus({ preventScroll: true });
      setTimeout(revealVisibleNow, 1500);
      window.dispatchEvent(new Event("portfolio:entered"));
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

  document.addEventListener("click", event => {
    if (navLinks?.classList.contains("open") && !event.target.closest(".navbar")) setMenu(false);
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 700) setMenu(false); });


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
    }, { threshold: 0.12, rootMargin: "0px 0px -4% 0px" });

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
  const setStatus = (message, kind = "") => {
    formStatus.textContent = message;
    formStatus.className = "form-status" + (kind ? ` ${kind}` : "");
  };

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
    setStatus("Sending your message...");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: new FormData(contactForm),
        headers: { Accept: "application/json" },
        signal: controller.signal
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Message could not be sent.");
      }

      contactForm.reset();
      setStatus("Message sent successfully. Thank you! 🎉", "ok");
    } catch (error) {
      let message = error.message || "Something went wrong.";
      if (error.name === "AbortError") message = "This is taking too long.";
      else if (error instanceof TypeError) message = navigator.onLine ? "Couldn't reach the server." : "You seem to be offline.";

      setStatus(`${message} Please try again, or email aayushmarasini40@gmail.com.`, "error");
    } finally {
      clearTimeout(timer);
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
    $$(".theme-dock button[data-theme]").forEach(b => b.classList.toggle("active", b.dataset.theme === name));

    try { localStorage.setItem("theme", name); } catch {}
    window.dispatchEvent(new Event("themechange"));
    return true;
  }

  $$(".theme-dock button[data-theme]").forEach(b => b.addEventListener("click", () => setTheme(b.dataset.theme)));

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
  if (finePointer && !lowPower) {
    let spotFrame = 0;
    let spotEvent = null;

    document.addEventListener("mousemove", event => {
      spotEvent = event;
      if (spotFrame) return;

      spotFrame = requestAnimationFrame(() => {
        spotFrame = 0;
        const card = spotEvent.target.closest?.(".glass-card, .project-card");
        if (!card) return;

        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${spotEvent.clientX - rect.left}px`);
        card.style.setProperty("--my", `${spotEvent.clientY - rect.top}px`);
      });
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

  if (heroCanvas && heroSection && !reduceMotion && !lowPower && window.innerWidth > 700) {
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
        "  dashboard  owner login (needs a PIN)",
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
      dashboard: () => { openDashboard(); return ["Opening the owner dashboard..."]; },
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
  // Never put an API key in this file. Leave it empty to use lite mode.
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
    const aiFacts = [
      "Mount Everest, on the border of Nepal and Tibet, is the highest mountain above sea level — about 8,849 metres tall. 🏔️",
      "The first computer \"bug\" was a real moth found stuck in a Harvard computer in 1947. 🦋",
      "A day on Venus is longer than its year — it spins very slowly. 🪐",
      "HTML is not a programming language. It's a markup language that describes the structure of a page.",
      "Honey found in ancient Egyptian tombs was still safe to eat after thousands of years. 🍯",
      "Octopuses have three hearts and blue blood. 🐙",
      "The first website ever made went online in 1991 — it was just text and links."
    ];
    const aiNotSure = "Hmm, I couldn\'t find a good answer for that. I\'m in lite mode, so I can look things up, calculate, convert units and explain coding basics. Try rephrasing, or say \"help\"! 😊";
    const round = n => Math.round(n * 1e4) / 1e4;

    const UNIT_GROUPS = {
      length: { km: 1000, kilometer: 1000, kilometers: 1000, kilometre: 1000, kilometres: 1000, m: 1, meter: 1, meters: 1, metre: 1, metres: 1, cm: 0.01, mm: 0.001, mile: 1609.344, miles: 1609.344, mi: 1609.344, ft: 0.3048, feet: 0.3048, foot: 0.3048, inch: 0.0254, inches: 0.0254, yard: 0.9144, yards: 0.9144 },
      mass: { kg: 1, kilogram: 1, kilograms: 1, g: 0.001, gram: 0.001, grams: 0.001, lb: 0.45359237, lbs: 0.45359237, pound: 0.45359237, pounds: 0.45359237, oz: 0.0283495, ounce: 0.0283495, ounces: 0.0283495 },
      volume: { l: 1, liter: 1, liters: 1, litre: 1, litres: 1, ml: 0.001, gallon: 3.78541, gallons: 3.78541 }
    };
    const TEMPS = { c: "c", celsius: "c", f: "f", fahrenheit: "f", k: "k", kelvin: "k" };

    function convertUnits(text) {
      const m = text.match(/^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*°?\s*([a-z]+)\s+(?:to|into)\s+°?([a-z]+)$/);
      if (!m) return null;

      const value = Number(m[1]), from = m[2], to = m[3];

      if (TEMPS[from] && TEMPS[to]) {
        const inC = { c: v => v, f: v => (v - 32) * 5 / 9, k: v => v - 273.15 }[TEMPS[from]](value);
        const out = { c: v => v, f: v => v * 9 / 5 + 32, k: v => v + 273.15 }[TEMPS[to]](inC);
        return `${value}° ${from} = ${round(out)}° ${to}`;
      }

      for (const group of Object.values(UNIT_GROUPS)) {
        if (group[from] && group[to]) return `${value} ${from} = ${round(value * group[from] / group[to])} ${to}`;
      }
      return null;
    }

    const codeTips = [
      { keys: ["center a div", "centre a div", "center div", "center a box"], text: "To center a box both ways, use flexbox on its parent:\n\n.parent {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}" },
      { keys: ["flexbox"], text: "Flexbox lines items up in a row or column. Put display: flex on the parent, then use justify-content (main direction) and align-items (cross direction). Add gap for spacing and flex-wrap: wrap to let items wrap." },
      { keys: ["css grid"], text: "CSS Grid makes 2D layouts. Three equal columns:\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}" },
      { keys: ["media query", "make it responsive", "responsive design"], text: "A media query changes CSS on certain screen sizes:\n\n@media (max-width: 700px) {\n  .menu { display: none; }\n}\n\nDesign the mobile layout first, then add queries for bigger screens." },
      { keys: ["let vs const", "const vs let", "let and const", "var let const"], text: "const = a value that won't be reassigned. let = a value that can change. Avoid var in new code. Rule of thumb: use const by default, and let only when you need to change it." },
      { keys: ["javascript function", "write a function", "how to make a function"], text: "A function is a reusable block of code:\n\nfunction greet(name) {\n  return \"Hello, \" + name + \"!\";\n}\n\nconsole.log(greet(\"Aayush\"));" },
      { keys: ["for loop", "javascript loop"], text: "A for loop repeats code:\n\nfor (let i = 0; i < 5; i++) {\n  console.log(i);\n}\n\nIt runs 5 times, with i = 0, 1, 2, 3, 4." },
      { keys: ["array method", "map and filter", "map filter"], text: "Handy array methods:\n• map — change every item\n• filter — keep items that pass a test\n• find — get the first match\n• reduce — combine everything into one value" },
      { keys: ["fetch api", "call an api", "how to fetch"], text: "fetch gets data from a server:\n\nconst res = await fetch(url);\nconst data = await res.json();\n\nWrap it in try/catch and check res.ok." },
      { keys: ["addeventlistener", "event listener", "click event"], text: "Run code when something happens:\n\nbutton.addEventListener(\"click\", () => {\n  alert(\"Clicked!\");\n});" },
      { keys: ["html boilerplate", "basic html", "html template", "html structure"], text: "A basic page:\n\n<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <title>My page</title>\n</head>\n<body>\n  <h1>Hello!</h1>\n</body>\n</html>" },
      { keys: ["what is git", "git basics", "git commit", "upload to github", "push to github"], text: "Git saves versions of your code:\n\ngit init\ngit add .\ngit commit -m \"first commit\"\n\nThen make a repo on GitHub and push to it. GitHub Pages can host your site for free." },
      { keys: ["host my website", "put my website online", "publish my website", "deploy", "netlify", "github pages"], text: "Free ways to put a site online:\n1. Netlify — drag your folder onto app.netlify.com/drop\n2. GitHub Pages — push to a repo, then turn on Pages in Settings\n3. Cloudflare Pages — connect a repo\nYou'll get a link to share." },
      { keys: ["difference between html", "html css and javascript", "html vs css"], text: "HTML = the structure (headings, text, images). CSS = the style (colors, layout, animation). JavaScript = the behavior (clicks, games, forms). Together they make a website." },
      { keys: ["debug", "console error", "not working", "bug in my code"], text: "Debugging tips:\n1. Press F12 and read the Console for red errors\n2. Read the first error — it names the file and line\n3. Use console.log() to see values\n4. Change one thing at a time\n5. Search the exact error message" }
    ];

    let lastTopic = null;
    let aiBusy = false;
    let greeted = false;

    $("#aiStatus").textContent = AI_ENDPOINT ? "online · AI mode" : "online · lite mode";

    const has = (t, ...words) => words.some(w => t.includes(w));
    const go = id => () => $(id)?.scrollIntoView({ behavior: "smooth" });
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function localReply(raw) {
      const t = raw.toLowerCase().trim();

      // calculator, percentages, square roots and unit conversion
      const expr = t.replace(/^(what is|what's|calculate|calc|solve)\s+/, "").replace(/[=?]+$/, "").trim();

      const pct = expr.match(/^(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)$/);
      if (pct) return { text: `${pct[1]}% of ${pct[2]} = ${round(pct[1] * pct[2] / 100)}` };

      const root = expr.match(/^(?:sqrt\s*\(?|square root of\s*)(\d+(?:\.\d+)?)\)?$/);
      if (root) return { text: `√${root[1]} = ${round(Math.sqrt(Number(root[1])))}` };

      const unit = convertUnits(expr);
      if (unit) return { text: unit };

      const math = expr.replace(/\^/g, "**");
      if (/^[\d\s+\-*/().%]+$/.test(math) && /\d/.test(math) && /[+\-*/%]/.test(math)) {
        try {
          const v = Function(`"use strict";return (${math})`)();
          if (Number.isFinite(v)) return { text: `${expr} = ${round(v)}` };
        } catch {}
      }

      if (/^(hi|hello|hey|namaste|yo|hola|sup)\b/.test(t))
        return { text: "Namaste! 👋 I'm Aayush AI. Ask me about Aayush, his skills, projects, or the games on this site." };
      if (has(t, "thank")) return { text: "You're welcome! 😊" };
      if (/\b(bye|goodbye|see you)\b/.test(t)) return { text: "Bye! Come back anytime 👋" };
      if (has(t, "your name", "who are you", "what are you"))
        return { text: "I'm Aayush AI ✦ — the assistant of this portfolio. I know all about Aayush and this website!" };

      if (has(t, "how are you", "how r u")) return { text: "I'm doing great, thanks for asking! 😊 What would you like to know?" };
      if (has(t, "who made you", "who created you", "who built you"))
        return { text: AI_ENDPOINT ? "Aayush built me for his website, and my answers come from a Claude AI model by Anthropic. ✦" : "Aayush built me for his website! Right now I'm in lite mode: I use built-in answers and Wikipedia. ✦" };
      if (has(t, "fun fact", "tell me a fact", "random fact", "did you know"))
        return { text: aiFacts[Math.floor(Math.random() * aiFacts.length)] };
      if (/\b(what time|current time|what'?s the date|today'?s date|what day)\b/.test(t))
        return { text: `It's ${new Date().toLocaleString()} on your device. 🕒` };

      if (/^(more|tell me more|continue|go on|keep going)$/.test(t)) {
        if (lastTopic && lastTopic.next < lastTopic.sentences.length) {
          const part = lastTopic.sentences.slice(lastTopic.next, lastTopic.next + 2).join("").trim();
          lastTopic.next += 2;
          return { text: `${part}\n\n(Source: Wikipedia — ${lastTopic.title})` };
        }
        return { text: "That's all I have on that one! Ask me something else. 😊" };
      }

      const tip = codeTips.find(x => x.keys.some(k => t.includes(k)));
      if (tip) return { text: tip.text };

      if (/^(write|compose|create|generate|translate|summari[sz]e|rewrite|draft)\b/.test(t) || has(t, "write me", "essay on", "poem about", "story about"))
        return { text: "That one needs my full AI brain, which isn't switched on yet. In lite mode I can look up facts, calculate, convert units, explain coding basics and chat about Aayush. 😊" };

      if (has(t, "flip a coin", "coin flip", "toss a coin")) return { text: Math.random() < 0.5 ? "Heads! 🪙" : "Tails! 🪙" };
      if (has(t, "roll a dice", "roll a die", "roll dice")) return { text: `You rolled a ${1 + Math.floor(Math.random() * 6)} 🎲` };
      if (has(t, "random number")) return { text: `Your random number is ${1 + Math.floor(Math.random() * 100)} (between 1 and 100).` };
      if (has(t, "are you real", "are you human", "are you a robot", "are you ai", "are you an ai"))
        return { text: "I'm an AI assistant living on Aayush's website — not a person. I try to be helpful and honest! 🤖" };
      const greet = t.match(/^good (morning|afternoon|evening|night)\b/);
      if (greet) return { text: `Good ${greet[1]}! 😊 How can I help?` };

      // general knowledge: questions that are not about Aayush or this website
      const siteWords = /\b(aayush|his|he|him|you|your|yours|this site|website|portfolio|here|games?|contact|skills?|projects?|terminal|theme|roadmap|faq|school)\b/;
      const askWord = /^(what|who|where|when|why|how|define|explain|meaning of|tell me about|capital of|search|wiki|google)\b/;
      if (askWord.test(t) && !siteWords.test(t)) return { lookup: t };

      if (has(t, "roadmap", "future", "goals", "next step"))
        return { text: "Aayush is learning step by step: now the basics (HTML, CSS, JavaScript), next stronger JavaScript and responsive design, later frameworks and backend ideas. 🗺️", run: go("#roadmap") };

      if (has(t, "skill", "learning", "his coding"))
        return { text: "Aayush is learning:\n• HTML — building web pages (78%)\n• CSS — layouts and motion (68%)\n• JavaScript — making sites interactive (48%)\n• Creativity — turning ideas into experiences (84%)" };

      if (has(t, "project", "built"))
        return { text: "Aayush's projects:\n1. Personal Portfolio (this site!)\n2. Creative Web Experiences\n3. Something new — coming soon 👀", run: go("#projects") };

      if (has(t, "game", "play", "snake", "tic-tac", "tic tac", "bored"))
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

      if (has(t, "confetti", "party", "celebrate"))
        return { text: "Party time! 🎉", run: () => confetti() };

      if (has(t, "help", "what can you do", "can you"))
        return { text: "I can tell you about Aayush, his skills and projects, take you to the games, tell jokes, do maths and unit conversions (try 12*7 or 10 km to miles), answer general questions from Wikipedia (try \"what is the sun?\"), explain coding basics (try \"how do I center a div?\"), change the site color (try \"make it green\"), and show you how to contact him." };

      if (has(t, "aayush", "about", "who is", "him"))
        return { text: "Aayush Marasini is a student at Oxford School who loves technology, web design and creative ideas. He's learning web development and building projects like this portfolio. 🚀", run: go("#about") };

      return t.length >= 3 && t.split(/\s+/).length <= 6 ? { lookup: t } : { text: aiNotSure };
    }

    function topicFrom(t) {
      const q = t.replace(/[?!.]+$/, "").trim();
      const m = q.match(/^(?:what(?:'s| is| are| was| were)|who(?:'s| is| are| was)|where(?:'s| is)|when (?:is|was|did)|define|explain|meaning of|tell me about|search|wiki|google)\s+(?:(?:an?|the)\s+)?(.+)$/);
      return m ? { q: m[1], exact: true } : { q, exact: false };
    }

    async function wiki(raw) {
      try {
        const { q, exact } = topicFrom(raw);
        const api = "https://en.wikipedia.org/w/api.php?format=json&origin=*&";
        let title = null;

        if (exact) {
          const o = await (await fetch(`${api}action=opensearch&limit=1&search=${encodeURIComponent(q)}`)).json();
          title = o[1]?.[0] || null;
        }
        if (!title) {
          const s = await (await fetch(`${api}action=query&list=search&srlimit=1&srsearch=${encodeURIComponent(q)}`)).json();
          title = s.query?.search?.[0]?.title || null;
        }
        if (!title) return null;

        const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
        if (!res.ok) return null;

        const d = await res.json();
        if (d.type === "disambiguation") return `"${d.title}" can mean several things. Try being a little more specific! 🔎`;
        if (!d.extract) return null;

        const sentences = d.extract.match(/[^.!?]+[.!?]+(\s|$)/g) || [d.extract];
        lastTopic = { title: d.title, sentences, next: 2 };
        let text = sentences.slice(0, 2).join("").trim();
        if (text.length > 420) text = text.slice(0, 417).trimEnd() + "...";

        return `${text}\n\n(Source: Wikipedia — ${d.title})`;
      } catch {
        return null;
      }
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
      let offline = false;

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
          offline = true;
        }
      } else {
        await sleep(500 + Math.random() * 500);
        reply = localReply(text);
      }

      if (reply.lookup) {
        const found = await wiki(reply.lookup);
        reply = found ? { text: found } : { text: aiNotSure };
      }
      if (offline) reply.text += "\n\n(My AI brain is offline right now, so I answered in lite mode.)";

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
          addMsg("bot", "Hi! I'm Aayush AI ✦\nAsk me about Aayush, or about anything else: science, space, countries, coding...");
        }
        setTimeout(() => aiInput.focus({ preventScroll: true }), 50);
      }
    }

    ["About Aayush", "Fun fact", "What is space?", "How do I center a div?", "Convert 10 km to miles", "Tell me a joke"].forEach(label => {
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


  /* ---------- ROBUSTNESS (images, keyboard) ---------- */
  let lastFocus = null;
  const restoreFocus = () => { lastFocus?.focus?.({ preventScroll: true }); lastFocus = null; };

  // profile photo: loading skeleton + friendly fallback if the file is missing
  const photo = $(".profile-photo");

  if (photo) {
    const frame = photo.closest(".photo-frame");
    const PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#161b26"/>' +
      '<text x="200" y="285" font-family="monospace" font-size="96" font-weight="700" fill="#7aa2f7" text-anchor="middle">A.M</text></svg>'
    );
    const done = () => frame?.classList.remove("loading");
    const useFallback = () => { photo.onerror = null; photo.src = PLACEHOLDER; done(); };

    if (photo.complete) {
      photo.naturalWidth ? done() : useFallback();
    } else {
      frame?.classList.add("loading");
      photo.addEventListener("load", done, { once: true });
      photo.addEventListener("error", useFallback, { once: true });
    }
  }

  // keep Tab inside open dialogs
  document.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;

    const dialog = $(".command-overlay.open .command-panel, .project-overlay.open .project-dialog, .dash-overlay.open .dash-panel");
    if (!dialog) return;

    const items = $$("button, input, a[href]", dialog).filter(el => !el.hidden && !el.disabled && el.offsetParent !== null);
    if (!items.length) return;

    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });


  /* ---------- CURSOR EFFECTS, PARALLAX & SECTION FOCUS ---------- */
  const rootEl = document.documentElement;
  const heroEl = $("#home");
  const ambientEl = $(".ambient");
  const fxOn = () => !rootEl.classList.contains("lite");

  if (finePointer && !reduceMotion && !lowPower && window.innerWidth > 760) {
    const light = document.createElement("div");
    const ring = document.createElement("div");
    const trail = document.createElement("canvas");
    light.className = "fx-light";
    ring.className = "fx-ring";
    trail.className = "fx-canvas";
    trail.setAttribute("aria-hidden", "true");
    document.body.append(light, ring, trail);

    const tctx = trail.getContext("2d");
    let tw = 0, th = 0;
    const sizeTrail = () => { tw = trail.width = window.innerWidth; th = trail.height = window.innerHeight; };
    sizeTrail();
    window.addEventListener("resize", sizeTrail);

    let mx = -100, my = -100, rx = -100, ry = -100, lastX = 0, lastY = 0, running = false;
    const sparks = [];

    function frame() {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;

      tctx.clearRect(0, 0, tw, th);
      tctx.fillStyle = accent;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.035;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        tctx.globalAlpha = p.life * 0.8;
        tctx.beginPath();
        tctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        tctx.fill();
      }
      tctx.globalAlpha = 1;

      const settled = Math.abs(mx - rx) < 0.1 && Math.abs(my - ry) < 0.1 && !sparks.length;
      if (settled) running = false;
      else requestAnimationFrame(frame);
    }

    const wake = () => { if (!running && fxOn()) { running = true; requestAnimationFrame(frame); } };

    document.addEventListener("mousemove", event => {
      mx = event.clientX;
      my = event.clientY;
      light.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      if (!fxOn()) return;

      if (Math.hypot(mx - lastX, my - lastY) > 14) {
        lastX = mx; lastY = my;
        sparks.push({ x: mx, y: my, vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8 + 0.3, life: 1, size: Math.random() * 2.2 + 1.2 });
        if (sparks.length > 40) sparks.shift();
      }
      wake();
    }, { passive: true });

    document.addEventListener("mouseover", event => {
      ring.classList.toggle("hot", Boolean(event.target.closest?.("a, button, summary, input, textarea, .ttt-cell, .mem-card, .project-card")));
    });
    document.addEventListener("mousedown", () => ring.classList.add("down"));
    document.addEventListener("mouseup", () => ring.classList.remove("down"));
    document.addEventListener("click", event => {
      if (!fxOn()) return;
      for (let k = 0; k < 10; k++) {
        const angle = (k / 10) * Math.PI * 2;
        sparks.push({ x: event.clientX, y: event.clientY, vx: Math.cos(angle) * 2.4, vy: Math.sin(angle) * 2.4, life: 1, size: 2.6 });
      }
      wake();
    });
    rootEl.addEventListener("mouseleave", () => ring.classList.add("gone"));
    rootEl.addEventListener("mouseenter", () => ring.classList.remove("gone"));

    // magnetic buttons
    $$(".button, .nav-cta").forEach(btn => {
      btn.addEventListener("mousemove", event => {
        const r = btn.getBoundingClientRect();
        btn.style.translate = `${(event.clientX - r.left - r.width / 2) * 0.15}px ${(event.clientY - r.top - r.height / 2) * 0.25}px`;
      });
      btn.addEventListener("mouseleave", () => { btn.style.translate = ""; });
    });
  }

  // parallax: layers drift at different speeds on scroll and follow the mouse in the hero
  if (heroEl && !reduceMotion && !lowPower) {
    let scrollFrame = 0, mouseFrame = 0, mouseEvent = null;

    window.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const y = window.scrollY;
        ambientEl?.style.setProperty("--sy", y);
        if (y < window.innerHeight * 2) heroEl.style.setProperty("--sy", y);
      });
    }, { passive: true });

    if (finePointer) {
      heroEl.addEventListener("mousemove", event => {
        mouseEvent = event;
        if (mouseFrame) return;
        mouseFrame = requestAnimationFrame(() => {
          mouseFrame = 0;
          const r = heroEl.getBoundingClientRect();
          heroEl.style.setProperty("--px", ((mouseEvent.clientX - r.left) / r.width - 0.5).toFixed(3));
          heroEl.style.setProperty("--py", ((mouseEvent.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
      }, { passive: true });

      heroEl.addEventListener("mouseleave", () => {
        heroEl.style.setProperty("--px", 0);
        heroEl.style.setProperty("--py", 0);
      });
    }
  }

  // the section under the cursor comes forward and glows
  if (finePointer && !reduceMotion && !lowPower) {
    let focused = null, focusFrame = 0, lastEvent = null;

    document.addEventListener("mousemove", event => {
      lastEvent = event;
      if (focusFrame) return;

      focusFrame = requestAnimationFrame(() => {
        focusFrame = 0;
        const section = lastEvent.target.closest?.("main > section.section") || null;

        if (section !== focused) {
          focused?.classList.remove("in-focus");
          section?.classList.add("in-focus");
          focused = section;
        }
        if (section) {
          const r = section.getBoundingClientRect();
          section.style.setProperty("--gx", `${lastEvent.clientX - r.left}px`);
          section.style.setProperty("--gy", `${lastEvent.clientY - r.top}px`);
        }
      });
    }, { passive: true });

    rootEl.addEventListener("mouseleave", () => { focused?.classList.remove("in-focus"); focused = null; });
  }


  /* ---------- VISITOR COUNTER + PIN-PROTECTED DASHBOARD ---------- */
  // Real visitor counting uses the Vercel function in api/counter.js (see README.md).
  // If it is not set up yet, the dashboard automatically runs in "local mode" (this browser only).
  const COUNTER_ENDPOINT = "/api/counter";
  let remoteCounter = false;

  const counterReady = (async () => {
    if (!COUNTER_ENDPOINT) return;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${COUNTER_ENDPOINT}?action=ping`, { signal: controller.signal, cache: "no-store" });
      clearTimeout(timer);
      const data = await res.json();
      remoteCounter = Boolean(res.ok && data.configured);
    } catch {
      remoteCounter = false;
    }
  })();

  const store = {
    get: key => { try { return localStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { localStorage.setItem(key, value); } catch {} }
  };
  const dayKey = offset => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);

  function readLocalStats() {
    try { return JSON.parse(store.get("localStats")) || { views: 0, days: {} }; }
    catch { return { views: 0, days: {} }; }
  }

  function recordVisit() {
    try {
      if (navigator.doNotTrack === "1" || store.get("owner") === "1") return;
      if (sessionStorage.getItem("counted")) return;
      sessionStorage.setItem("counted", "1");
    } catch { return; }

    let id = store.get("vid");
    if (!id) {
      id = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      store.set("vid", id);
    }

    if (remoteCounter) {
      fetch(`${COUNTER_ENDPOINT}?action=hit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
        keepalive: true
      }).catch(() => {});
    } else {
      const stats = readLocalStats();
      stats.views++;
      stats.days[dayKey(0)] = (stats.days[dayKey(0)] || 0) + 1;
      store.set("localStats", JSON.stringify(stats));
    }
  }

  async function hashPin(pin) {
    const text = `aayush-dashboard:${pin}`;
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 5381;
    for (const ch of text) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
    return String(h);
  }

  function localData() {
    const stats = readLocalStats();
    const days = [];
    for (let i = 6; i >= 0; i--) days.push({ date: dayKey(i), views: stats.days[dayKey(i)] || 0 });
    return { views: stats.views, visitors: stats.views ? 1 : 0, today: stats.days[dayKey(0)] || 0, days };
  }

  async function remoteData(pin) {
    const res = await fetch(`${COUNTER_ENDPOINT}?action=stats`, { headers: { "X-Pin": pin }, cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) throw new Error("Wrong PIN.");
    if (res.status === 429) throw new Error(data.error || "Too many tries. Please wait 15 minutes.");
    if (!res.ok) throw new Error("Couldn't load the stats. Please try again.");
    return data;
  }

  const dashOverlay = document.createElement("div");
  dashOverlay.className = "dash-overlay";
  dashOverlay.innerHTML = `
    <section class="dash-panel" role="dialog" aria-modal="true" aria-labelledby="dashTitle">
      <div class="dialog-top">
        <span class="dialog-label" id="dashTitle">OWNER DASHBOARD</span>
        <button class="dialog-close" id="dashClose" type="button" aria-label="Close dashboard">×</button>
      </div>

      <form class="dash-lock" id="dashLock">
        <p class="dash-lead" id="dashLead"></p>
        <input id="dashPin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="••••" aria-label="PIN">
        <button class="button button-primary" id="dashSubmit" type="submit">Unlock <span>↗</span></button>
        <p class="dash-error" id="dashError" role="alert"></p>
      </form>

      <div id="dashView" hidden>
        <p class="dash-mode" id="dashMode"></p>
        <div class="dash-cards">
          <div class="dash-card"><b id="dashViews">0</b><span>TOTAL VIEWS</span></div>
          <div class="dash-card"><b id="dashVisitors">0</b><span>VISITORS</span></div>
          <div class="dash-card"><b id="dashToday">0</b><span>TODAY</span></div>
          <div class="dash-card"><b id="dashWeek">0</b><span>LAST 7 DAYS</span></div>
        </div>
        <div class="dash-chart" id="dashChart" role="img" aria-label="Views in the last 7 days"></div>
        <div class="dash-actions">
          <button class="button button-ghost" id="dashRefresh" type="button">Refresh</button>
          <button class="button button-ghost" id="dashLockBtn" type="button">Lock</button>
        </div>
        <p class="dash-note" id="dashNote"></p>
      </div>
    </section>
  `;
  document.body.appendChild(dashOverlay);

  let dashPin = "";
  let dashCreating = false;

  function showLock() {
    dashPin = "";
    dashCreating = !remoteCounter && !store.get("pinHash");
    $("#dashLead").textContent = dashCreating
      ? "First time here? Create a PIN (4 to 12 digits) to protect your dashboard."
      : "Enter your PIN to see your visitor stats.";
    $("#dashSubmit").firstChild.textContent = dashCreating ? "Create PIN " : "Unlock ";
    $("#dashError").textContent = "";
    $("#dashPin").value = "";
    $("#dashLock").hidden = false;
    $("#dashView").hidden = true;
  }

  function showStats(data) {
    $("#dashLock").hidden = true;
    $("#dashView").hidden = false;

    const week = data.days.reduce((sum, d) => sum + d.views, 0);
    $("#dashViews").textContent = data.views;
    $("#dashVisitors").textContent = data.visitors;
    $("#dashToday").textContent = data.today;
    $("#dashWeek").textContent = week;

    const mode = $("#dashMode");
    mode.textContent = remoteCounter ? "● LIVE — counting visitors from every device" : "● LOCAL MODE — counts visits from this browser only";
    mode.classList.toggle("local", !remoteCounter);
    $("#dashNote").textContent = remoteCounter
      ? "Your own visits on this device are not counted. Visitors are anonymous: only a random ID is stored, never names or emails."
      : "To count everyone who visits, connect a free Upstash Redis database and add DASH_PIN on Vercel (steps are in README.md). Until then these numbers only come from this browser.";

    const max = Math.max(1, ...data.days.map(d => d.views));
    const chart = $("#dashChart");
    chart.replaceChildren();

    data.days.forEach(day => {
      const col = document.createElement("div");
      const count = document.createElement("em");
      const bar = document.createElement("i");
      const label = document.createElement("span");
      col.className = "dash-bar";
      count.textContent = day.views;
      bar.style.height = `${Math.max(4, (day.views / max) * 80)}px`;
      bar.title = `${day.date}: ${day.views}`;
      label.textContent = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });
      col.append(count, bar, label);
      chart.appendChild(col);
    });
  }

  async function openDashboard() {
    lastFocus = document.activeElement;
    await counterReady;
    showLock();
    dashOverlay.classList.add("open");
    setTimeout(() => $("#dashPin").focus({ preventScroll: true }), 60);
  }

  function closeDashboard() {
    if (!dashOverlay.classList.contains("open")) return;
    dashOverlay.classList.remove("open");
    dashPin = "";
    restoreFocus();
  }

  $("#dashLock").addEventListener("submit", async event => {
    event.preventDefault();
    const pin = $("#dashPin").value.trim();
    const error = $("#dashError");

    if (!/^\d{4,12}$/.test(pin)) { error.textContent = "The PIN must be 4 to 12 digits."; return; }
    error.textContent = "";

    try {
      let data;
      if (remoteCounter) {
        data = await remoteData(pin);
        store.set("owner", "1"); // stop counting your own visits
      } else if (dashCreating) {
        store.set("pinHash", await hashPin(pin));
        data = localData();
      } else {
        if ((await hashPin(pin)) !== store.get("pinHash")) throw new Error("Wrong PIN.");
        data = localData();
      }
      dashPin = pin;
      showStats(data);
    } catch (err) {
      error.textContent = err instanceof TypeError ? "Couldn't reach the counter. Check your internet." : (err.message || "Something went wrong.");
    }
  });

  $("#dashRefresh").addEventListener("click", async () => {
    try { showStats(remoteCounter ? await remoteData(dashPin) : localData()); }
    catch (err) { showLock(); $("#dashError").textContent = err.message || "Please unlock again."; }
  });
  $("#dashLockBtn").addEventListener("click", showLock);
  $("#dashClose").addEventListener("click", closeDashboard);
  dashOverlay.addEventListener("click", event => { if (event.target === dashOverlay) closeDashboard(); });
  $("#ownerBtn")?.addEventListener("click", openDashboard);

  counterReady.then(recordVisit);


  /* ---------- BACKGROUND VIDEO + REACTIONS ---------- */
  const bgVideo = $("#bgVideo");

  if (bgVideo) {
    const slowNet = netInfo && /(^|-)2g$/.test(netInfo.effectiveType || "");
    const allowed = !reduceMotion && !lowPower && !slowNet;
    let entered = false;

    const syncBg = () => {
      const lite = rootEl.classList.contains("lite");
      if (allowed && entered && !lite && !document.hidden) {
        if (!bgVideo.getAttribute("src")) bgVideo.src = bgVideo.dataset.src;
        bgVideo.play().catch(() => {});
      } else {
        bgVideo.pause();
      }
    };

    window.addEventListener("portfolio:entered", () => { entered = true; syncBg(); });
    window.addEventListener("sitemode", syncBg);
    document.addEventListener("visibilitychange", syncBg);
  }

  $$(".react-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const r = btn.getBoundingClientRect();

      for (let i = 0; i < 6; i++) {
        const el = document.createElement("span");
        el.className = "float-emoji";
        el.textContent = btn.dataset.emoji;
        el.style.left = `${r.left + r.width / 2 + (Math.random() - 0.5) * 30}px`;
        el.style.top = `${r.top}px`;
        el.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
        el.style.setProperty("--rot", `${(Math.random() - 0.5) * 60}deg`);
        el.style.animationDelay = `${i * 70}ms`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1700);
      }
    });
  });


  /* ---------- PLAYABLE BACKGROUND ---------- */
  const playCanvas = $("#bgPlay");
  const playBtn = $("#playBtn");

  if (playCanvas && playBtn) {
    if (reduceMotion || lowPower) {
      playBtn.hidden = true;
    } else {
      const pctx = playCanvas.getContext("2d");
      const MODES = ["Float", "Swarm", "Drop", "Off"];
      const HINTS = [
        "Float: particles run from your cursor. Hold click to pull them in, then let go to explode!",
        "Swarm: the particles orbit your cursor. Click to scatter them.",
        "Drop: gravity is on! Push them around and watch them bounce.",
        "Background play is off."
      ];
      const COUNT = window.innerWidth < 760 ? 60 : 130;
      const parts = [];
      let sprites = [];
      let modeIndex = 0, W = 0, H = 0, running = false, started = false, last = 0;
      let mx = -9999, my = -9999, pressed = false, lastMove = 0;

      const rgba = (hex, a) => {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
      };

      function buildSprites() {
        sprites = [accent, "#c084fc", "#38bdf8", "#f472b6"].map(color => {
          const s = document.createElement("canvas");
          s.width = s.height = 48;
          const g = s.getContext("2d");
          const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
          grad.addColorStop(0, rgba(color, 0.95));
          grad.addColorStop(0.3, rgba(color, 0.45));
          grad.addColorStop(1, rgba(color, 0));
          g.fillStyle = grad;
          g.fillRect(0, 0, 48, 48);
          return s;
        });
      }

      function size() {
        W = playCanvas.width = window.innerWidth;
        H = playCanvas.height = window.innerHeight;
      }

      const makePart = ttl => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6,
        r: Math.random() * 2.2 + 0.9, c: Math.floor(Math.random() * 4),
        ph: Math.random() * 6.28, ttl: ttl || 0
      });

      function shock(x, y, force, radius, spawn) {
        parts.forEach(p => {
          const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
          if (d < radius) {
            const f = (1 - d / radius) * force;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        });
        for (let i = 0; i < spawn && parts.length < COUNT + 60; i++) {
          const a = Math.random() * 6.28, sp = Math.random() * 5 + 2;
          const p = makePart(100);
          p.x = x; p.y = y; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
          parts.push(p);
        }
      }

      function update(now, k) {
        const mode = MODES[modeIndex];
        const active = mx > -999 && now - lastMove < 5000;

        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          if (p.ttl) { p.ttl -= k; if (p.ttl <= 0) { parts.splice(i, 1); continue; } }

          const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy) || 1;

          if (mode === "Float") {
            p.vx += (Math.random() - 0.5) * 0.03 * k;
            p.vy += (Math.random() - 0.5) * 0.03 * k;
            if (active && pressed && d < 340) {
              const f = ((340 - d) / 340) * 0.9 * k;
              p.vx -= (dx / d) * f; p.vy -= (dy / d) * f;
            } else if (active && d < 150) {
              const f = ((150 - d) / 150) * 1.2 * k;
              p.vx += (dx / d) * f; p.vy += (dy / d) * f;
            }
            const damp = Math.pow(0.985, k); p.vx *= damp; p.vy *= damp;
          } else if (mode === "Swarm") {
            if (active) {
              const pull = Math.min(1, 220 / (d + 40)) * 0.05 * k;
              p.vx -= (dx / d) * pull + (dy / d) * 0.045 * k;
              p.vy -= (dy / d) * pull - (dx / d) * 0.045 * k;
            }
            const damp = Math.pow(0.975, k); p.vx *= damp; p.vy *= damp;
          } else {
            p.vy += 0.22 * k;
            if (active && d < 130) {
              const f = ((130 - d) / 130) * 1.6 * k;
              p.vx += (dx / d) * f; p.vy += (dy / d) * f;
            }
            p.vx *= Math.pow(0.995, k);
            if (p.y > H - p.r) { p.y = H - p.r; p.vy *= -0.72; p.vx *= 0.98; }
            if (p.x < p.r) { p.x = p.r; p.vx *= -0.8; }
            if (p.x > W - p.r) { p.x = W - p.r; p.vx *= -0.8; }
          }

          const sp = Math.hypot(p.vx, p.vy);
          if (sp > 14) { p.vx *= 14 / sp; p.vy *= 14 / sp; }
          p.x += p.vx * k;
          p.y += p.vy * k;

          if (mode !== "Drop") {
            if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
            if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
          }
        }
      }

      function draw(now) {
        pctx.clearRect(0, 0, W, H);
        pctx.globalCompositeOperation = "lighter";
        for (const p of parts) {
          const fade = p.ttl ? Math.min(1, p.ttl / 40) : 1;
          pctx.globalAlpha = (0.55 + 0.35 * Math.sin(now * 0.002 + p.ph)) * fade;
          const s = p.r * 9;
          pctx.drawImage(sprites[p.c], p.x - s / 2, p.y - s / 2, s, s);
        }
        pctx.globalAlpha = 1;
        pctx.globalCompositeOperation = "source-over";
      }

      function loop(now) {
        if (!running) return;
        const k = Math.min(2.5, (now - last) / 16.67 || 1);
        last = now;
        update(now, k);
        draw(now);
        requestAnimationFrame(loop);
      }

      function syncPlay() {
        const should = started && MODES[modeIndex] !== "Off" && !rootEl.classList.contains("lite") && !document.hidden;
        if (should && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
        else if (!should) { running = false; if (MODES[modeIndex] === "Off") pctx.clearRect(0, 0, W, H); }
      }

      size();
      buildSprites();
      for (let i = 0; i < COUNT; i++) parts.push(makePart());

      window.addEventListener("resize", size);
      window.addEventListener("themechange", buildSprites);
      window.addEventListener("sitemode", syncPlay);
      window.addEventListener("portfolio:entered", () => { started = true; syncPlay(); });
      document.addEventListener("visibilitychange", syncPlay);

      document.addEventListener("pointermove", event => { mx = event.clientX; my = event.clientY; lastMove = performance.now(); }, { passive: true });
      document.addEventListener("pointerdown", event => { mx = event.clientX; my = event.clientY; lastMove = performance.now(); pressed = true; });
      const release = () => {
        if (!pressed) return;
        pressed = false;
        if (running) shock(mx, my, MODES[modeIndex] === "Float" ? 9 : 6, 320, 12);
      };
      document.addEventListener("pointerup", release);
      document.addEventListener("pointercancel", release);
      rootEl.addEventListener("mouseleave", () => { mx = my = -9999; pressed = false; });

      playBtn.addEventListener("click", () => {
        modeIndex = (modeIndex + 1) % MODES.length;
        playBtn.textContent = `BG: ${MODES[modeIndex]}`;
        parts.forEach(p => { p.vx += (Math.random() - 0.5) * 2; p.vy += (Math.random() - 0.5) * 2; });
        showToast(HINTS[modeIndex]);
        syncPlay();
      });
    }
  }

  // time-aware greeting + decoding effect on section labels
  const greetEl = $("#heroGreeting");
  if (greetEl) {
    const hour = new Date().getHours();
    greetEl.textContent = hour < 5 ? "UP LATE? I'M AAYUSH"
      : `${hour < 12 ? "GOOD MORNING" : hour < 17 ? "GOOD AFTERNOON" : "GOOD EVENING"}, I'M AAYUSH`;
  }

  if (!reduceMotion && !lowPower && "IntersectionObserver" in window) {
    const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_#";

    const decode = el => {
      const finalText = el.textContent;
      let frame = 0;
      const timer = setInterval(() => {
        frame++;
        const reveal = Math.floor((frame / 22) * finalText.length);
        el.textContent = finalText.split("").map((ch, i) =>
          ch === " " || i < reveal ? ch : CHARS[Math.floor(Math.random() * CHARS.length)]).join("");
        if (frame >= 22) { clearInterval(timer); el.textContent = finalText; }
      }, 32);
    };

    const decodeObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        decodeObserver.unobserve(entry.target);
        decode(entry.target);
      });
    }, { threshold: 0.6 });

    $$(".section-heading .eyebrow, .contact-top .eyebrow").filter(el => !el.children.length).forEach(el => decodeObserver.observe(el));
  }


  /* ---------- PRESENTATION MODE ---------- */
  function setPresent(on, announce = false) {
    const root = document.documentElement;
    root.classList.toggle("present", on);
    root.classList.toggle("lite", on || lowPower);
    $("#presentBtn")?.setAttribute("aria-pressed", String(on));
    window.dispatchEvent(new Event("sitemode"));
    try { localStorage.setItem("present", on ? "1" : "0"); } catch {}
    if (announce) showToast(on ? "Presentation mode on — games, terminal and chat hidden" : "Presentation mode off");
  }

  $("#presentBtn")?.addEventListener("click", () => setPresent(!document.documentElement.classList.contains("present"), true));

  let startPresent = new URLSearchParams(window.location.search).get("mode") === "present";
  try { if (!startPresent) startPresent = localStorage.getItem("present") === "1"; } catch {}
  if (startPresent) setPresent(true);


  /* ---------- PRINT / SAVE AS PDF ---------- */
  $("#printBtn")?.addEventListener("click", () => window.print());

  window.addEventListener("beforeprint", () => {
    $$("details").forEach(d => { d.open = true; });
    $$(".reveal").forEach(el => el.classList.add("visible"));
  });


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
        <button class="command-item" data-target="#roadmap"><span>Roadmap</span><span>Go to section ↗</span></button>
        <button class="command-item" data-target="#faq"><span>FAQ</span><span>Go to section ↗</span></button>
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
    lastFocus = document.activeElement;
    commandOverlay.classList.add("open");
    searchInput.value = "";
    commandItems.forEach(item => (item.hidden = false));
    setTimeout(() => searchInput.focus(), 100);
  }

  function closeCommandMenu() {
    if (!commandOverlay.classList.contains("open")) return;
    commandOverlay.classList.remove("open");
    restoreFocus();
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
      <div class="dialog-details"></div>
      <div class="dialog-links"></div>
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
      ? (title.innerText ?? title.textContent).replace(/\s+/g, " ").trim()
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

    const details = $(".dialog-details", projectOverlay);
    details.replaceChildren();

    [["WHAT I BUILT", "built"], ["THE PROBLEM", "problem"], ["WHAT I LEARNED", "learned"]].forEach(([label, key]) => {
      const text = card.dataset[key];
      if (!text) return;
      const box = document.createElement("div");
      const small = document.createElement("small");
      const p = document.createElement("p");
      small.textContent = label;
      p.textContent = text;
      box.append(small, p);
      details.appendChild(box);
    });

    const links = $(".dialog-links", projectOverlay);
    links.replaceChildren();

    [["Live demo ↗", "live"], ["Source code ↗", "code"]].forEach(([label, key]) => {
      const url = card.dataset[key];
      if (!url || !/^https?:\/\//.test(url)) return;
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = label;
      links.appendChild(a);
    });

    lastFocus = document.activeElement;
    projectOverlay.classList.add("open");
    dialogClose.focus();
  }

  function closeProjectModal() {
    if (!projectOverlay.classList.contains("open")) return;
    projectOverlay.classList.remove("open");
    restoreFocus();
  }

  $$(".project-card").forEach(card => {
    const button = document.createElement("button");
    button.className = "project-details-button";
    button.type = "button";
    button.textContent = "View project details ↗";
    button.addEventListener("click", () => openProjectModal(card));

    $(".project-main > div", card)?.appendChild(button);
  });

  $$(".project-card").forEach(card => {
    card.addEventListener("click", event => {
      if (!event.target.closest("button, a")) openProjectModal(card);
    });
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
      closeDashboard();
      setMenu(false);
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