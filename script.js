(() => {
  "use strict";

  // SHORTCUT SELECTORS
  const $ = (selector, parent = document) =>
    parent.querySelector(selector);

  const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];


  // ELEMENTS
  const intro = $("#intro");
  const entranceVideo = $("#entranceVideo");
  const mainSite = $("#mainSite");

  const enterButton = $("#enterButton");
  const skipButton = $("#skipButton");
  const startButton = $("#startButton");

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;


  // INTRO VIDEO
  if (entranceVideo) {
    entranceVideo.play().catch(() => {
      // Browser may block autoplay.
    });
  }


  // ENTER PORTFOLIO
  function enterPortfolio() {

    if (!intro || intro.classList.contains("exit")) return;

    intro.classList.add("exit");

    mainSite?.classList.remove("hidden");

    document.body.style.overflow = "";

    window.setTimeout(() => {

      intro.remove();

      entranceVideo?.pause();

      revealVisibleNow();

    }, 850);
  }

  enterButton?.addEventListener("click", enterPortfolio);
  skipButton?.addEventListener("click", enterPortfolio);


  // VIDEO SOUND TOGGLE
  startButton?.addEventListener("click", async () => {

    if (!entranceVideo) return;

    try {

      if (entranceVideo.muted) {

        entranceVideo.muted = false;
        entranceVideo.volume = 0.65;

        await entranceVideo.play();

        startButton.textContent =
          "Sound on · tap to mute";

      } else {

        entranceVideo.muted = true;

        startButton.textContent =
          "Sound off · tap for sound";

      }

    } catch {

      startButton.textContent = "Sound unavailable";

    }

  });


  // MOBILE NAVIGATION
  const menuToggle = $("#menuToggle");
  const navLinks = $("#navLinks");

  menuToggle?.addEventListener("click", () => {

    const open = navLinks?.classList.toggle("open") ?? false;

    menuToggle.setAttribute(
      "aria-expanded",
      String(open)
    );

    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation"
    );

    menuToggle.textContent = open ? "✕" : "☰";

  });


  // CLOSE MOBILE MENU AFTER CLICK
  $$("#navLinks a").forEach(link => {

    link.addEventListener("click", () => {

      navLinks?.classList.remove("open");

      menuToggle?.setAttribute(
        "aria-expanded",
        "false"
      );

      if (menuToggle) {

        menuToggle.textContent = "☰";

        menuToggle.setAttribute(
          "aria-label",
          "Open navigation"
        );

      }

    });

  });


  // TYPING ANIMATION
  const typingText = $("#typingText");

  const words = [
    "Student",
    "Web Designer",
    "Creative Learner",
    "Future Developer"
  ];

  let wordIndex = 0;
  let letterIndex = 0;
  let deleting = false;


  function typeWords() {

    if (!typingText) return;

    const word = words[wordIndex];

    typingText.textContent =
      word.slice(0, letterIndex);


    if (!deleting) {

      letterIndex++;

      if (letterIndex > word.length) {

        deleting = true;

        window.setTimeout(typeWords, 1250);

        return;
      }

    } else {

      letterIndex--;

      if (letterIndex < 0) {

        deleting = false;

        letterIndex = 0;

        wordIndex =
          (wordIndex + 1) % words.length;

      }

    }


    window.setTimeout(
      typeWords,
      deleting ? 42 : 85
    );

  }


  if (!reduceMotion) {

    typeWords();

  } else if (typingText) {

    typingText.textContent = "Student";

  }


  // SCROLL REVEAL
  function revealVisibleNow() {

    $$(".reveal").forEach(element => {

      if (
        element.getBoundingClientRect().top <
        window.innerHeight * 0.92
      ) {

        element.classList.add("visible");

      }

    });

  }


  if (
    "IntersectionObserver" in window &&
    !reduceMotion
  ) {

    const revealObserver =
      new IntersectionObserver(entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            entry.target.classList.add("visible");

            revealObserver.unobserve(entry.target);

          }

        });

      }, {
        threshold: 0.12
      });


    $$(".reveal").forEach(element => {

      revealObserver.observe(element);

    });

  } else {

    $$(".reveal").forEach(element => {

      element.classList.add("visible");

    });

  }


  // CUSTOM CURSOR
  const cursorDot = $(".cursor-dot");
  const cursorRing = $(".cursor-ring");


  if (
    window.matchMedia("(pointer: fine)").matches &&
    !reduceMotion &&
    cursorDot &&
    cursorRing
  ) {

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;

    let ringX = mouseX;
    let ringY = mouseY;


    document.addEventListener("mousemove", event => {

      mouseX = event.clientX;
      mouseY = event.clientY;

      cursorDot.style.left = `${mouseX}px`;
      cursorDot.style.top = `${mouseY}px`;

    }, {
      passive: true
    });


    function animateCursor() {

      ringX += (mouseX - ringX) * 0.17;
      ringY += (mouseY - ringY) * 0.17;

      cursorRing.style.left = `${ringX}px`;
      cursorRing.style.top = `${ringY}px`;

      requestAnimationFrame(animateCursor);

    }

    animateCursor();


    // CURSOR HOVER EFFECT
    $$("a, button, .glass-card, .project-card")
      .forEach(element => {

        element.addEventListener("mouseenter", () => {

          cursorRing.classList.add("hovering");

        });

        element.addEventListener("mouseleave", () => {

          cursorRing.classList.remove("hovering");

        });

      });

  }


  // 3D PHOTO TILT EFFECT
  const photoFrame = $("#photoFrame");
  const heroArt = $("#heroArt");


  if (
    photoFrame &&
    heroArt &&
    window.matchMedia("(pointer: fine)").matches &&
    !reduceMotion
  ) {

    heroArt.addEventListener("mousemove", event => {

      const rect = heroArt.getBoundingClientRect();

      const x =
        (event.clientX - rect.left) / rect.width - 0.5;

      const y =
        (event.clientY - rect.top) / rect.height - 0.5;


      photoFrame.style.transform = `
        rotateY(${x * 9}deg)
        rotateX(${-y * 9}deg)
      `;

    });


    heroArt.addEventListener("mouseleave", () => {

      photoFrame.style.transform =
        "rotateY(0deg) rotateX(0deg)";

    });

  }


  // SMOOTH PARALLAX EFFECT
  const orbs = $$(".orb");
  const heroCopy = $(".hero-copy");

  let scrollY = window.scrollY;
  let targetScrollY = scrollY;

  let ticking = false;


  function onScroll() {

    targetScrollY = window.scrollY;

    if (!ticking) {

      ticking = true;

      requestAnimationFrame(updateScrollEffects);

    }

  }


  function updateScrollEffects() {

    scrollY +=
      (targetScrollY - scrollY) * 0.12;


    if (Math.abs(targetScrollY - scrollY) < 0.2) {

      scrollY = targetScrollY;

    }


    // BACKGROUND ORBS PARALLAX
    orbs.forEach((orb, index) => {

      const speed = 0.035 + index * 0.018;

      orb.style.transform = `
        translate3d(0, ${scrollY * speed}px, 0)
      `;

    });


    // HERO IMAGE PARALLAX
    if (heroArt && window.innerWidth > 700) {

      heroArt.style.translate =
        `0 ${Math.min(scrollY * 0.055, 55)}px`;

    }


    // HERO TEXT PARALLAX
    if (heroCopy && window.innerWidth > 700) {

      heroCopy.style.translate =
        `0 ${Math.min(scrollY * 0.022, 24)}px`;

    }


    // SCROLL PROGRESS BAR
    const scrollable =
      document.documentElement.scrollHeight -
      window.innerHeight;

    const progress = scrollable > 0
      ? (window.scrollY / scrollable) * 100
      : 0;

    const progressBar = $(".scroll-progress");

    if (progressBar) {

      progressBar.style.width = `${progress}%`;

    }


    if (scrollY !== targetScrollY) {

      requestAnimationFrame(updateScrollEffects);

    } else {

      ticking = false;

    }

  }


  if (!reduceMotion) {

    window.addEventListener(
      "scroll",
      onScroll,
      { passive: true }
    );

  }


  // ACTIVE NAVIGATION SECTION
  const navItems = $$("#navLinks a");


  if ("IntersectionObserver" in window) {

    const sectionObserver =
      new IntersectionObserver(entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            navItems.forEach(link => {

              link.classList.toggle(
                "active",
                link.getAttribute("href") ===
                `#${entry.target.id}`
              );

            });

          }

        });

      }, {
        rootMargin: "-35% 0px -55% 0px"
      });


    $$("main section[id]").forEach(section => {

      sectionObserver.observe(section);

    });

  }


  // CONTACT FORM
  const contactForm = $("#contactForm");
  const formStatus = $("#formStatus");


  contactForm?.addEventListener("submit", async event => {

    event.preventDefault();

    const button = $(
      "button[type='submit']",
      contactForm
    );

    const accessKey = $(
      "input[name='access_key']",
      contactForm
    )?.value.trim();


    // CHECK WEB3FORMS ACCESS KEY
    if (
      !accessKey ||
      accessKey === "YOUR_WEB3FORMS_ACCESS_KEY"
    ) {

      if (formStatus) {

        formStatus.textContent =
          "Please add your Web3Forms access key in index.html, or email me directly.";

      }

      return;

    }


    button.disabled = true;
    button.innerHTML = "Sending…";

    if (formStatus) {

      formStatus.textContent = "";

    }


    try {

      const response = await fetch(
        "https://api.web3forms.com/submit",
        {
          method: "POST",

          body: new FormData(contactForm),

          headers: {
            Accept: "application/json"
          }
        }
      );


      const result = await response.json();


      if (!response.ok || !result.success) {

        throw new Error(
          result.message || "Message could not be sent."
        );

      }


      // SUCCESS
      contactForm.reset();

      if (formStatus) {

        formStatus.textContent =
          "Message sent successfully. Thank you!";

      }

    } catch (error) {

      if (formStatus) {

        formStatus.textContent =
          error.message ||
          "Something went wrong. Please try again.";

      }

    } finally {

      button.disabled = false;

      button.innerHTML =
        'Send message <span>↗</span>';

    }

  });


  // CURRENT YEAR
  const year = $("#year");

  if (year) {

    year.textContent = new Date().getFullYear();

  }


  // INITIALIZE WEBSITE
  document.body.style.overflow = "";

  console.log("Aayush Marasini portfolio initialized.");

})();
// =================================
// PREMIUM INTERACTION ANIMATIONS
// =================================

// Staggered reveal animation
const animatedCards = document.querySelectorAll(
  ".skill-card, .project-card, .education-card"
);

if (!reduceMotion) {
  animatedCards.forEach((card, index) => {
    card.style.transitionDelay = `${(index % 4) * 100}ms`;
  });
}

// 3D card tilt effect
if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
  document.querySelectorAll(
    ".skill-card, .project-card, .glass-card"
  ).forEach(card => {

    card.addEventListener("mousemove", event => {
      const rect = card.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      const rotateY = (x - 0.5) * 8;
      const rotateX = (0.5 - y) * 8;

      card.style.transform =
        `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}

// Magnetic button effect
if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
  document.querySelectorAll(".button").forEach(button => {

    button.addEventListener("mousemove", event => {
      const rect = button.getBoundingClientRect();

      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      button.style.transform =
        `translate(${x * 0.08}px, ${y * 0.08}px)`;
    });

    button.addEventListener("mouseleave", () => {
      button.style.transform = "";
    });
  });
}

// Animate skill bars when visible
const skillCards = document.querySelectorAll(".skill-card");

if (!reduceMotion && "IntersectionObserver" in window) {
  const skillObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        skillObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.4 });

  skillCards.forEach(card => skillObserver.observe(card));
}
