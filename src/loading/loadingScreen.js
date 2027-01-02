function clampProgress(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : 0;
}

export function createLoadingScreen(root = document) {
  const screen = root.querySelector('#loading-screen');
  const media = root.querySelector('#cinematic');
  const phase = root.querySelector('#loading-phase');
  const caption = root.querySelector('#loading-caption');
  const detail = root.querySelector('#loading-detail');
  const percent = root.querySelector('#loading-percent');
  const progress = root.querySelector('#loading-progress');
  const retry = root.querySelector('#loading-retry');
  let complete = false;
  let retryAction = null;

  function update(event = {}) {
    if (complete || !screen) return;
    const value = clampProgress(event.progress);
    if (phase && event.label) phase.textContent = event.label;
    if (detail && event.detail) detail.textContent = event.detail;
    if (percent) percent.textContent = `${Math.round(value * 100)}%`;
    if (progress) progress.style.width = `${value * 100}%`;
    if (screen) screen.dataset.phase = event.phase || screen.dataset.phase || 'loading';
  }

  function scene(event = {}) {
    if (complete || !screen) return;
    screen.dataset.scene = event.id || '';
    if (caption && event.name) caption.textContent = event.name;
    if (detail && event.caption) detail.textContent = event.caption;
  }

  function fallback(message = 'Film still unavailable; showing a poster fallback.') {
    if (complete || !screen) return;
    screen.classList.add('is-fallback');
    media?.classList.add('is-fallback');
    if (media) {
      media.hidden = false;
      media.dataset.fallback = 'true';
      if (!media.style.backgroundImage) {
        media.style.backgroundImage = 'url("./assets/cinematic/film/01-coast-boulevard.jpg")';
        media.style.backgroundSize = 'cover';
        media.style.backgroundPosition = 'center';
      }
    }
    if (detail) detail.textContent = message;
  }

  function completeLoading() {
    if (complete) return;
    update({ progress: 1, label: 'Ready', detail: 'BAYSIDE is ready.' });
    complete = true;
    if (screen) {
      screen.classList.add('is-complete');
      screen.hidden = true;
    }
    if (media) media.hidden = true;
  }

  function fail(error, onRetry) {
    if (complete || !screen) return;
    const message = error instanceof Error ? error.message : String(error);
    screen.classList.add('is-error');
    if (phase) phase.textContent = 'BAYSIDE could not start';
    if (detail) detail.textContent = message;
    if (percent) percent.textContent = '—';
    retryAction = onRetry;
    if (retry) {
      retry.hidden = false;
      retry.onclick = () => retryAction?.();
    }
  }

  if (retry) retry.hidden = true;
  return {
    update,
    scene,
    fallback,
    complete: completeLoading,
    fail,
    get isComplete() { return complete; },
  };
}
