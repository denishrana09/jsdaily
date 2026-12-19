import { checkMachine, startWash } from './laundry-api.js';

export function setUpStartButton(button, message, machineId) {
  let starting = false;

  button.addEventListener('click', async () => {
    if (starting) return;
    try {
      const { ready, hint } = await checkMachine(machineId);
      if (!ready) throw new Error(hint);

      starting = true;
      const { minutes } = await startWash(machineId);
      message.textContent = `Started. Ready in ${minutes} minutes.`;
    } catch (error) {
      message.textContent = error.message;
    } finally {
      starting = false;
    }
  });
}
