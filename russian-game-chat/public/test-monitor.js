// FPS монитор
(function() {
  let frameCount = 0;
  let lastTime = performance.now();
  let fps = 0;

  function updateFPS() {
    frameCount++;
    const currentTime = performance.now();

    if (currentTime - lastTime >= 1000) {
      fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
      frameCount = 0;
      lastTime = currentTime;

      const fpsElement = document.getElementById('fps-counter');
      if (fpsElement) {
        fpsElement.textContent = `${fps}FPS`;
        fpsElement.className = `text-sm font-mono ${
          fps >= 50 ? 'text-green-400' :
          fps >= 30 ? 'text-yellow-400' :
          'text-red-400'
        }`;
      }
    }

    requestAnimationFrame(updateFPS);
  }

  updateFPS();
})();