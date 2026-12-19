const STORAGE_KEY = 'kitchen-screen.sound';

export function setUpOrderChime(button, playChime) {
  let soundOn = localStorage.getItem(STORAGE_KEY) !== 'false';

  function updateButton() {
    button.textContent = soundOn ? 'Sound: on' : 'Sound: off';
  }

  button.addEventListener('click', () => {
    soundOn = !soundOn;
    localStorage.setItem(STORAGE_KEY, String(soundOn));
    updateButton();
  });

  updateButton();

  return function onNewOrder() {
    if (soundOn) playChime();
  };
}
