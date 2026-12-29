(() => {
  const root = document.querySelector(".home");
  const q = (s) => root.querySelector(s);
  let seed = 2743;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = q("#stars");
  for (let i = 0; i < 230; i++) {
    const x = 1200 * rand(),
      y = 420 * rand();
    if (x > 350 && x < 850 && y > 95) continue;
    stars.insertAdjacentHTML(
      "beforeend",
      '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (0.4 + rand() * 1.25) +
        '" opacity="' +
        (0.25 + rand() * 0.7) +
        '"/>',
    );
  }
  for (const [x, y, z] of [
    [170, 140, 0.9],
    [299, 246, 0.55],
    [405, 73, 0.65],
    [700, 54, 0.43],
    [1050, 100, 0.7],
    [957, 159, 0.38],
    [98, 243, 0.5],
  ]) {
    stars.insertAdjacentHTML(
      "beforeend",
      '<use href="#spark" transform="translate(' +
        x +
        " " +
        y +
        ") scale(" +
        z +
        ')"/>',
    );
  }
  const slopes = [
    [
      [0, 348],
      [120, 388],
      [274, 466],
      [418, 493],
      [574, 516],
      [665, 509],
      [816, 468],
      [934, 444],
      [1060, 386],
      [1200, 322],
    ],
    [
      [0, 394],
      [162, 457],
      [262, 501],
      [458, 540],
      [530, 547],
      [715, 541],
      [858, 516],
      [1020, 449],
      [1200, 380],
    ],
    [
      [0, 461],
      [220, 542],
      [430, 588],
      [625, 611],
      [840, 573],
      [1200, 454],
    ],
  ];
  slopes.forEach((pts, k) => {
    const g = q("#trees" + k);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i - 1],
        [c, d] = pts[i];
      for (let x = a; x < c; x += 2 + rand() * (3 + k * 4)) {
        if (k !== 2 && Math.abs(x - 614) < 70 + 40 * k) continue;
        const scale =
          (0.055 +
            Math.pow(Math.abs(x - 610) / 610, 2) * [0.43, 0.95, 1.8][k]) *
          (0.25 + rand() * 0.8);
        const y = b + ((d - b) * (x - a)) / (c - a) + 2;
        g.insertAdjacentHTML(
          "beforeend",
          '<use href="#pine" transform="translate(' +
            x +
            " " +
            (y - scale * 66) +
            ") scale(" +
            scale +
            ')"/>',
        );
      }
    }
  });
  q(".actions").hidden = false;
  q(".mark").disabled = false;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let manual = false;
  try {
    manual = localStorage.getItem("alpe-theme");
  } catch {}
  function theme(dark) {
    root.classList.toggle("dark", dark);
    document
      .querySelectorAll("meta[name=theme-color]")
      .forEach((m) => (m.content = dark ? "#09122a" : "#fffaf0"));
    q(".toggle").setAttribute("aria-pressed", String(dark));
  }
  theme(manual ? manual === "night" : system.matches);
  system.addEventListener("change", () => {
    if (!manual) theme(system.matches);
  });
  q(".toggle").onclick = () => {
    manual = root.classList.contains("dark") ? "day" : "night";
    try {
      localStorage.setItem("alpe-theme", manual);
    } catch {}
    theme(manual === "night");
  };
  let animations = [];
  const lights = q("#lights");
  for (let i = 0; i < 30; i++) {
    const x = rand() * 1200;
    const y = 610 - 140 * Math.pow(Math.abs(x - 600) / 600, 1.8) + rand() * 50;
    lights.insertAdjacentHTML(
      "beforeend",
      '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        (1 + rand() * 1.7) +
        '" style="animation-delay:-' +
        rand() * 7 +
        's"/>',
    );
  }
  root.querySelectorAll("#trees2 use").forEach((tree, i) => {
    if (i % 2) return;
    const wrap = document.createElementNS("http://www.w3.org/2000/svg", "g");
    wrap.classList.add("breeze");
    wrap.style.animationDelay = -rand() * 6 + "s";
    tree.before(wrap);
    wrap.append(tree);
  });
  const pause = q(".pause");
  function freeze(frozen) {
    root.classList.toggle("still", frozen);
    syncBattle();
    pause.setAttribute(
      "aria-label",
      frozen ? "Resume animation" : "Pause animation",
    );
    for (const a of animations)
      if (a.playState !== "finished") frozen ? a.pause() : a.play();
  }
  pause.onclick = () => freeze(!root.classList.contains("still"));
  motion.addEventListener("change", () => {
    animations.forEach((a) => a.cancel());
    animations = [];
  });
  function replay() {
    animations.forEach((a) => a.cancel());
    animations = [];
    function run(selector, from, to, duration, delay = 0) {
      animations.push(
        q(selector).animate([from, to], {
          duration,
          delay,
          fill: "backwards",
          easing: "cubic-bezier(.33,0,.2,1)",
        }),
      );
    }
    if (motion.matches) {
      run(".mark", { opacity: 0.4 }, { opacity: 1 }, 250);
      return;
    }
    run(".peak", { strokeDashoffset: 1 }, { strokeDashoffset: 0 }, 870);
    run(
      ".orb",
      { transform: "translateY(45px)" },
      { transform: "translateY(0)" },
      670,
      510,
    );
    run(
      ".rays",
      { transform: "scale(.52)", opacity: 0 },
      { transform: "scale(1)", opacity: 1 },
      390,
      1050,
    );
    run(
      "h1",
      { opacity: 0, transform: "translateY(9px)" },
      { opacity: 1, transform: "none" },
      590,
      820,
    );
    run("p", { opacity: 0 }, { opacity: 1 }, 570, 1190);
    if (root.classList.contains("still")) {
      root.classList.remove("still");
      syncBattle();
      pause.setAttribute("aria-label", "Pause animation");
    }
    for (const spark of root.querySelectorAll(".flash")) {
      spark.getAnimations().forEach((a) => (a.currentTime = 0));
    }
    run(
      ".hills",
      { transform: "translateY(50px)", opacity: 0.15 },
      { transform: "none", opacity: 1 },
      1250,
    );
    run(
      ".valley",
      { transform: "translateY(90px)", opacity: 0 },
      { transform: "none", opacity: 1 },
      1430,
      80,
    );
    run(
      ".woods",
      { transform: "translateY(140px)" },
      { transform: "none" },
      1570,
      150,
    );
    run(
      ".front",
      { transform: "translateY(190px)" },
      { transform: "none" },
      1740,
      210,
    );
  }
  q(".play").onclick = q(".mark").onclick = replay;
  const channel = q(".banks>path");
  const wide = channel.getAttribute("d");
  const compact = matchMedia("(max-width:680px)");
  function fit() {
    channel.setAttribute(
      "d",
      compact.matches
        ? "M688 -1H774C848 41 547 62 830 127Q1020 166 979 223Q912 255 1097 314Q1230 350 1150 445L1200 572V650H0V580Q340 528 680 484Q1140 404 920 320Q795 260 919 204Q929 176 763 141C446 73 754 33 688 -1"
        : wide,
    );
  }
  fit();
  compact.addEventListener("change", fit);
  const riverbank = q("#riverbank");
  for (const [x, y, size] of [
    [648, 76, 0.8],
    [590, 140, 1.3],
    [619, 150, 0.9],
    [675, 322, 1.2],
    [712, 344, 0.65],
    [1110, 237, 1.8],
    [1160, 251, 2.4],
    [1135, 245, 1.5],
    [1083, 486, 1.25],
    [1117, 484, 1.9],
    [1180, 556, 2.3],
    [451, 491, 1.2],
    [507, 470, 0.82],
    [489, 480, 0.66],
  ]) {
    riverbank.insertAdjacentHTML(
      "beforeend",
      '<use href="#pine" fill="var(--near)" transform="translate(' +
        x +
        " " +
        (y - size * 68) +
        ") scale(" +
        size +
        ')"/>',
    );
  }

  const game = q("#game"),
    sea = q(".sea");
  function drift() {
    if (motion.matches || root.classList.contains("still")) return;
    const t = Math.max(
      0,
      Math.min(
        1,
        (innerHeight - game.getBoundingClientRect().top) /
          (innerHeight + game.offsetHeight),
      ),
    );
    sea.style.transform = "scale(" + (1.13 - 0.13 * t) + ")";
  }
  window.addEventListener("scroll", drift, { passive: true });
  drift();
  // Battle coordinates are local to the 800 × 520 sea illustration.
  const duel = q(".duel");
  const ships = [q(".hero-ship"), q(".raider")];
  const effects = q(".salvo");
  const [flash, smoke, ball, hit, splash, ring] = effects.children;
  const shots = [
    { x: 334, y: 360, endX: 580, endY: 275, angle: -42 },
    { x: 499, y: 229, endX: 370, endY: 451, angle: 197, miss: true },
    { x: 334, y: 360, endX: 487, endY: 327, angle: -42, miss: true },
    { x: 499, y: 229, endX: 205, endY: 435, angle: 197 },
  ];
  let elapsed = 0,
    previous = 0,
    frame = 0,
    visible = false;
  function place(node, x, y, scale, opacity, angle = 0) {
    node.setAttribute("opacity", Math.max(0, opacity));
    if (opacity > 0)
      node.setAttribute(
        "transform",
        `translate(${x} ${y}) rotate(${angle}) scale(${scale})`,
      );
  }
  function battle(now) {
    if (previous) elapsed += Math.min(now - previous, 80);
    previous = now;
    const turn = Math.floor(elapsed / 2200) % shots.length;
    const shot = shots[turn],
      t = (elapsed % 2200) / 1000;
    const { x, y, endX, endY, angle, miss } = shot;
    const flight = 0.77;
    const impact = t - flight;
    const kick = (s) =>
      s < 0 ? 0 : Math.sin(Math.min(s * 11, Math.PI)) * Math.exp(-5 * s);
    ships.forEach((ship, i) => {
      const phase = elapsed * 0.002 + i * 3;
      const recoil = i === turn % 2 ? kick(t) : miss ? 0 : kick(impact);
      ship.setAttribute(
        "transform",
        `translate(${-18 * recoil} ${5 * Math.sin(phase)}) rotate(${1.7 * Math.cos(phase) - 4 * recoil} 240 325)`,
      );
    });
    place(flash, x, y, 1 + t, 1 - t / 0.18, angle);
    const direction = turn % 2 ? -1 : 1;
    for (let i = 0; i < smoke.children.length; i++) {
      const age = t - i * 0.07;
      place(
        smoke.children[i],
        x + direction * (16 + age * (20 + i * 25)),
        y - age * (66 - i * 16),
        0.45 + age,
        age < 0 ? 0 : 0.8 - age * 0.7,
      );
    }
    // A constant horizontal speed and quadratic vertical displacement.
    const u = t / flight,
      arc = turn % 2 ? 300 : 180;
    place(
      ball,
      x + (endX - x) * u,
      y + (endY - y) * u - arc * u * (1 - u),
      1,
      u < 1 ? 1 : 0,
      (Math.atan2(endY - y - arc * (1 - 2 * u), endX - x) * 180) / Math.PI,
    );
    const age = Math.max(0, impact);
    place(
      hit,
      endX,
      endY,
      0.5 + age * 2,
      miss || impact < 0 ? 0 : 1 - age * 2.7,
      age * 75,
    );
    place(
      splash,
      endX,
      endY,
      Math.sin(Math.min(age * 4, Math.PI)),
      !miss || impact < 0 ? 0 : 1 - age,
    );
    place(ring, endX, endY, 0.3 + age * 1.6, !miss || impact < 0 ? 0 : 1 - age);
    frame = requestAnimationFrame(battle);
  }
  function syncBattle() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (motion.matches) {
      effects.setAttribute("visibility", "hidden");
      ships.forEach((ship) => ship.removeAttribute("transform"));
    } else if (visible && !root.classList.contains("still")) {
      effects.removeAttribute("visibility");
      frame = requestAnimationFrame(battle);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncBattle();
  }).observe(duel);
  motion.addEventListener("change", syncBattle);
  if (!motion.matches) replay();
})();
