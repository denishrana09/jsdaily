const RULES = {
  fullName: [(text) => text !== '', 'Please tell us your name.'],
  email: [(text) => text.includes('@'), 'An email address has an @.'],
  hoursAlone: [(text) => /^(\d|10)$/.test(text), 'Whole hours, 0 to 10.'],
};

function check(field) {
  const [passes, message] = RULES[field.name];
  const ok = passes(field.value.trim());
  field.setAttribute('aria-invalid', String(!ok));
  field.nextElementSibling.textContent = ok ? '' : message;
  return ok;
}

export function setUpAdoptionForm(form) {
  const fields = Object.keys(RULES).map((name) => form.elements[name]);

  form.addEventListener('submit', (event) => {
    if (fields.map(check).every(Boolean)) return;
    event.preventDefault();
    fields.find((field) => field.matches('[aria-invalid="true"]')).focus();
  });
}
