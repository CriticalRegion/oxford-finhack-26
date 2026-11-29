import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

const { getCase } = vi.hoisted(() => ({ getCase: vi.fn() }));
vi.mock("@/lib/store", () => ({ getStore: () => ({ getCase }) }));

const post = (value: unknown) => POST(new Request("http://localhost/api/voice/speak", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(value),
}));
const message = (seq: number, from: "resident" | "agent", text: string, lang = "en") => ({
  seq, from, text, textEn: "different English text", lang, at: "2026-11-29T12:00:00Z",
});
const mockCase = (id: string, messages: ReturnType<typeof message>[]) => ({ id, messages });

beforeEach(() => {
  vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
  vi.stubEnv("ELEVENLABS_KEY", "");
  vi.stubEnv("ELEVENLABS_VOICE_ID", "");
  vi.stubEnv("ELEVENLABS_MODEL", "");
  getCase.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("voice", () => {
  it("uses ELEVENLABS_KEY when the primary key is absent", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    vi.stubEnv("ELEVENLABS_KEY", "alias-test-key");
    const fetch = vi.fn().mockResolvedValue(new Response("audio"));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("alias-test", [message(2, "agent", "hello")]));
    expect(await (await GET()).json()).toEqual({ enabled: true });
    expect((await post({ caseId: "alias-test" })).status).toBe(200);
    expect(fetch.mock.calls[0][1].headers["xi-api-key"]).toBe("alias-test-key");
  });

  it("reports configuration and refuses a missing key", async () => {
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    expect(await (await GET()).json()).toEqual({ enabled: false });
    const res = await post({ caseId: "case" });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "voice is not configured" });
  });

  it("refuses invalid requests, missing cases, non-agent messages and long replies", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect((await GET()).status).toBe(200);
    expect(await (await GET()).json()).toEqual({ enabled: true });
    expect((await post({})).status).toBe(400);
    expect((await post({ caseId: "case", seq: "x" })).status).toBe(400);
    expect((await post({ caseId: "case", seq: null })).status).toBe(400);
    getCase.mockResolvedValueOnce(null);
    expect((await post({ caseId: "missing" })).status).toBe(404);
    getCase.mockResolvedValue(mockCase("case", [message(1, "resident", "hello")]));
    expect((await post({ caseId: "case" })).status).toBe(404);
    expect((await post({ caseId: "case", seq: 1 })).status).toBe(404);
    getCase.mockResolvedValue(mockCase("case", [message(2, "agent", "a".repeat(601))]));
    const long = await post({ caseId: "case" });
    expect(long.status).toBe(413);
    expect(await long.json()).toEqual({ error: "message is too long to speak" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("speaks the stored language and caches the selected message", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3])));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("arabic-test", [message(1, "resident", "hello"), message(2, "agent", "مرحبا", "ar")]));
    const first = await post({ caseId: "arabic-test", seq: 2, text: "do not speak this" });
    expect(first.status).toBe(200);
    expect(first.headers.get("content-type")).toBe("audio/mpeg");
    expect(first.headers.get("cache-control")).toBe("private, max-age=3600");
    expect(first.headers.get("x-voice-cache")).toBe("miss");
    const second = await post({ caseId: "arabic-test" });
    expect(second.headers.get("x-voice-cache")).toBe("hit");
    expect([...new Uint8Array(await first.arrayBuffer())]).toEqual([...new Uint8Array(await second.arrayBuffer())]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toContain("/EXAVITQu4vr4xnSDxMaL?output_format=mp3_44100_128");
    expect(JSON.parse(init.body)).toEqual({ text: "مرحبا", language_code: "ar", model_id: "eleven_flash_v2_5" });
  });

  it("does not replay another reply of the same length after a case reset", async () => {
    const fetch = vi.fn().mockResolvedValueOnce(new Response("first")).mockResolvedValueOnce(new Response("second"));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("reset-test", [message(2, "agent", "hello")]));
    expect(await (await post({ caseId: "reset-test" })).text()).toBe("first");
    getCase.mockResolvedValue(mockCase("reset-test", [message(2, "agent", "other")]));
    const res = await post({ caseId: "reset-test" });
    expect(res.headers.get("x-voice-cache")).toBe("miss");
    expect(await res.text()).toBe("second");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("coalesces simultaneous requests for the same reply", async () => {
    let finish!: (response: Response) => void;
    const fetch = vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; }));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("concurrent-test", [message(2, "agent", "hello")]));
    const first = post({ caseId: "concurrent-test" });
    const second = post({ caseId: "concurrent-test" });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    finish(new Response("audio"));
    const results = await Promise.all([first, second]);
    expect(results.map((r) => r.headers.get("x-voice-cache")).sort()).toEqual(["hit", "miss"]);
    expect(await Promise.all(results.map((r) => r.text()))).toEqual(["audio", "audio"]);
  });

  it("uses configured voice and model and selects the last agent reply", async () => {
    vi.stubEnv("ELEVENLABS_VOICE_ID", "voice-test");
    vi.stubEnv("ELEVENLABS_MODEL", "model-test");
    const fetch = vi.fn().mockResolvedValue(new Response("audio"));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("settings-test", [
      message(2, "agent", "first"),
      message(3, "resident", "words"),
      message(4, "agent", "last", "es"),
    ]));
    expect((await post({ caseId: "settings-test" })).status).toBe(200);
    expect(fetch.mock.calls[0][0]).toContain("/voice-test?");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ text: "last", language_code: "es", model_id: "model-test" });
  });

  it("evicts the oldest audio once the cache reaches 60 entries", async () => {
    const fetch = vi.fn().mockImplementation(async () => new Response("audio"));
    vi.stubGlobal("fetch", fetch);
    const messages = Array.from({ length: 61 }, (_, i) => message(i + 1, "agent", `reply ${i + 1}`));
    getCase.mockResolvedValue(mockCase("eviction-test", messages));
    for (const m of messages) expect((await post({ caseId: "eviction-test", seq: m.seq })).status).toBe(200);
    expect((await post({ caseId: "eviction-test", seq: 61 })).headers.get("x-voice-cache")).toBe("hit");
    expect((await post({ caseId: "eviction-test", seq: 1 })).headers.get("x-voice-cache")).toBe("miss");
    expect(fetch).toHaveBeenCalledTimes(62);
  });

  it("returns a short provider status or safe reason without provider details", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response("provider secret", { status: 429 }))
      .mockRejectedValueOnce(new Error("sensitive provider details"))
      .mockRejectedValueOnce(new DOMException("deadline reached", "TimeoutError"));
    vi.stubGlobal("fetch", fetch);
    getCase.mockResolvedValue(mockCase("failed-test", [message(2, "agent", "hello")]));
    const first = await post({ caseId: "failed-test" });
    expect(first.status).toBe(502);
    expect(await first.json()).toEqual({ error: "voice provider failed (429)" });
    const second = await post({ caseId: "failed-test" });
    expect(second.status).toBe(502);
    expect(await second.json()).toEqual({ error: "voice provider failed (request failed)" });
    const third = await post({ caseId: "failed-test" });
    expect(third.status).toBe(502);
    expect(await third.json()).toEqual({ error: "voice provider failed (timeout)" });
  });
});
