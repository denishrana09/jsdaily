export default async function ({ load, assert }) {
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  let doorOpen = true;
  let running = false;
  let charges = 0;
  const { setUpStartButton } = await load({
    modules: {
      './laundry-api.js': {
        checkMachine: async () => {
          await settle();
          if (doorOpen) return { ready: false, hint: 'Please shut the door.' };
          return running ? { ready: false, hint: 'This machine is in use.' } : { ready: true };
        },
        startWash: async () => {
          charges++;
          await settle();
          running = true;
          return { minutes: 40 };
        },
      },
    },
  });
  const button = new EventTarget();
  const message = { textContent: '' };
  const click = () => button.dispatchEvent(new Event('click'));
  const wait = async () => { for (let i = 0; i < 6; i++) await settle(); };
  setUpStartButton(button, message, 'W3');

  click();
  await wait();
  assert.equal(message.textContent, 'Please shut the door.');
  assert.equal(charges, 0);

  doorOpen = false;
  click();
  click();
  await wait();
  assert.equal(message.textContent, 'Started. Ready in 40 minutes.');
  assert.equal(charges, 1);

  click();
  await wait();
  assert.equal(message.textContent, 'This machine is in use.');
  assert.equal(charges, 1);
}
