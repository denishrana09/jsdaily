const ACTIVITY = ['pointerdown', 'keydown', 'wheel'];

export function startIdleLock(lockScreen, minutes) {
  let timer;

  const restart = () => {
    clearTimeout(timer);
    timer = setTimeout(lockScreen, minutes * 60_000);
  };

  for (const type of ACTIVITY) {
    document.addEventListener(type, () => restart(), { passive: true });
  }
  restart();

  return function stop() {
    clearTimeout(timer);
    for (const type of ACTIVITY) {
      document.removeEventListener(type, restart);
    }
  };
}
