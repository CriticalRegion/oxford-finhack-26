import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react", () => ({
  useSyncExternalStore: (subscribe: (listener: () => void) => () => void, get: () => unknown) => {
    subscribe(() => {});
    return get();
  },
}));

class FakeAudio {
  static instances: FakeAudio[] = [];
  static playResult: () => Promise<void> = () => Promise.resolve();
  src = "";
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pause = vi.fn();
  play = vi.fn().mockImplementation(() => FakeAudio.playResult());
  constructor() { FakeAudio.instances.push(this); }
}

beforeEach(() => {
  vi.resetModules();
  FakeAudio.instances = [];
  FakeAudio.playResult = () => Promise.resolve();
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal("window", { addEventListener: vi.fn() });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("voice player", () => {
  it("checks whether voice is enabled once for all subscribers", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ enabled: true }) });
    vi.stubGlobal("fetch", fetch);
    const { useVoiceEnabled } = await import("./useVoice");
    expect(useVoiceEnabled()).toBe(false);
    expect(useVoiceEnabled()).toBe(false);
    await vi.waitFor(() => expect(useVoiceEnabled()).toBe(true));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses one audio element and replays the same blob without fetching", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["audio"]) });
    vi.stubGlobal("fetch", fetch);
    const { useVoice } = await import("./useVoice");
    const first = useVoice().play("case", 2);
    await vi.waitFor(() => expect(useVoice()).toMatchObject({ state: "playing", playingKey: "case:2:" }));
    expect(FakeAudio.instances).toHaveLength(1);
    FakeAudio.instances[0].onended?.();
    await first;
    expect(useVoice()).toMatchObject({ state: "idle", playingKey: null });
    const replay = useVoice().play("case", 2);
    await vi.waitFor(() => expect(useVoice().state).toBe("playing"));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(FakeAudio.instances).toHaveLength(1);
    useVoice().stop();
    await replay;
    expect(useVoice().state).toBe("idle");
  });

  it("reports request, autoplay and decode failures without rejecting", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValue({ ok: true, blob: async () => new Blob(["audio"]) });
    vi.stubGlobal("fetch", fetch);
    const { useVoice } = await import("./useVoice");
    await expect(useVoice().play("request", 1)).resolves.toBeUndefined();
    expect(useVoice()).toMatchObject({ state: "error", playingKey: "request:1:" });

    FakeAudio.playResult = () => Promise.reject(new DOMException("blocked", "NotAllowedError"));
    const autoplay = useVoice().play("autoplay", 2);
    await expect(autoplay).resolves.toBeUndefined();
    expect(useVoice()).toMatchObject({ state: "error", playingKey: "autoplay:2:" });

    FakeAudio.playResult = () => Promise.resolve();
    const decode = useVoice().play("decode", 3);
    await vi.waitFor(() => expect(useVoice().state).toBe("playing"));
    FakeAudio.instances[0].onerror?.();
    await expect(decode).resolves.toBeUndefined();
    expect(useVoice()).toMatchObject({ state: "error", playingKey: "decode:3:" });
  });

  it("stops an in-flight request when another reply starts", async () => {
    let finishFirst!: (value: { ok: boolean; blob: () => Promise<Blob> }) => void;
    const fetch = vi.fn()
      .mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }))
      .mockResolvedValueOnce({ ok: true, blob: async () => new Blob(["second"]) });
    vi.stubGlobal("fetch", fetch);
    const { useVoice } = await import("./useVoice");
    const first = useVoice().play("case", 1);
    const second = useVoice().play("case", 2);
    await expect(first).resolves.toBeUndefined();
    await vi.waitFor(() => expect(useVoice()).toMatchObject({ state: "playing", playingKey: "case:2:" }));
    finishFirst({ ok: true, blob: async () => new Blob(["first"]) });
    await Promise.resolve();
    expect(FakeAudio.instances).toHaveLength(1);
    useVoice().stop();
    await second;
  });

  it("revokes evicted blobs and clears the remaining blobs on pagehide", async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(["audio"]) });
    vi.stubGlobal("fetch", fetch);
    let count = 0;
    vi.mocked(URL.createObjectURL).mockImplementation(() => `blob:${++count}`);
    const revoke = vi.mocked(URL.revokeObjectURL);
    const addEventListener = vi.fn();
    vi.stubGlobal("window", { addEventListener });
    const { useVoice: voice } = await import("./useVoice");
    for (let seq = 1; seq <= 13; seq++) {
      const completion = voice().play("case", seq);
      await vi.waitFor(() => expect(voice().state).toBe("playing"));
      FakeAudio.instances[0].onended?.();
      await completion;
    }
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith("blob:1");
    const cleanup = addEventListener.mock.calls.find(([event]) => event === "pagehide")?.[1];
    expect(cleanup).toBeTypeOf("function");
    cleanup();
    expect(revoke).toHaveBeenCalledTimes(13);
  });
});
