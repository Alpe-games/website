// Keep the controls below the film's captions. Native controls work without JS.
for (const player of document.querySelectorAll(".player")) {
  const film = player.querySelector("video");
  const controls = document.createElement("div");
  controls.className = "controls";
  controls.innerHTML = `
    <button type="button" class="play">Play</button>
    <input type="range" min="0" max="39" step="0.1" value="0" aria-label="Video position" disabled>
    <span class="time">0:00 / 0:39</span>
    <button type="button" class="expand">Expand</button>`;
  const play = controls.querySelector(".play");
  const position = controls.querySelector("input");
  const time = controls.querySelector(".time");
  const expand = controls.querySelector(".expand");

  function timestamp(seconds) {
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }

  function progress() {
    const elapsed = timestamp(film.currentTime);
    const total = timestamp(Number(position.max));
    position.value = film.currentTime;
    position.setAttribute("aria-valuetext", elapsed + " of " + total);
    time.textContent = elapsed + " / " + total;
  }

  function fallback() {
    film.controls = true;
    film.removeEventListener("click", toggle);
    controls.remove();
  }

  async function toggle() {
    if (!film.paused) {
      film.pause();
      return;
    }
    try {
      await film.play();
    } catch (error) {
      if (error.name !== "AbortError") fallback();
    }
  }

  film.addEventListener("error", fallback);
  film.addEventListener("loadedmetadata", () => {
    position.max = film.duration;
    position.disabled = false;
    progress();
  });
  film.addEventListener("timeupdate", progress);
  film.addEventListener("play", () => { play.textContent = "Pause"; });
  film.addEventListener("pause", () => { play.textContent = "Play"; });
  film.addEventListener("ended", () => { play.textContent = "Replay"; });
  position.addEventListener("input", () => { film.currentTime = Number(position.value); });
  play.addEventListener("click", toggle);
  film.addEventListener("click", toggle);
  if (document.fullscreenEnabled && player.requestFullscreen) {
    expand.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await player.requestFullscreen();
      } catch {
        fallback();
      }
    });
    document.addEventListener("fullscreenchange", () => {
      expand.textContent = document.fullscreenElement === player ? "Exit" : "Expand";
    });
  } else {
    expand.remove();
  }
  player.append(controls);
  film.controls = false;
  film.tabIndex = -1;
}
