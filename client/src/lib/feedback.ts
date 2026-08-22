export const QUEUE_CONFIRMATION_SOUND = "/manus-storage/queue-confirmation_83e363d7.mp3";

export function playQueueConfirmation() {
  if (typeof Audio === "undefined") return;

  try {
    const sound = new Audio(QUEUE_CONFIRMATION_SOUND);
    sound.volume = 0.35;
    const playback = sound.play();
    void playback?.catch(() => undefined);
  } catch {
    // Audio feedback must never block a reception action.
  }
}
