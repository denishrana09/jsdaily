export function watchFuelForm(form) {
  const { litres, save } = form.elements;
  const hint = form.querySelector('.hint');

  function check() {
    const tooMuch = Number(litres.value) > Number(litres.dataset.tankSize);

    hint.textContent = tooMuch
      ? `This tank only holds ${litres.dataset.tankSize} litres.`
      : '';
    save.disabled = tooMuch || !litres.validity.valid;
  }

  litres.addEventListener('input', check);
  check();
}
