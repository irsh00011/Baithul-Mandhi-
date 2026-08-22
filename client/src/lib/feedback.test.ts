import { afterEach, describe, expect, it, vi } from "vitest";
import { playQueueConfirmation, QUEUE_CONFIRMATION_SOUND } from "./feedback";

describe("queue confirmation feedback", () => {
  const originalAudio = globalThis.Audio;

  afterEach(() => {
    Object.defineProperty(globalThis, "Audio", { configurable: true, value: originalAudio });
  });

  it("plays the supplied confirmation sound at a restrained volume", () => {
    const play = vi.fn().mockResolvedValue(undefined);
    const audio = { volume: 0, play };
    const AudioMock = vi.fn(() => audio);
    Object.defineProperty(globalThis, "Audio", { configurable: true, value: AudioMock });

    playQueueConfirmation();

    expect(AudioMock).toHaveBeenCalledWith(QUEUE_CONFIRMATION_SOUND);
    expect(audio.volume).toBe(0.35);
    expect(play).toHaveBeenCalledOnce();
  });
});
