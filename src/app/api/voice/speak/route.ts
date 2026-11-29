// Synthetic ElevenLabs stock voice; only stored agent replies can be spoken.
import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";
import { body, fail } from "../../_lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type CachedVoice = { text: string; lang: string; bytes: ArrayBuffer };
const g = globalThis as unknown as {
  __frontlineVoiceCache?: Map<string, CachedVoice>;
  __frontlineVoicePending?: Map<string, Promise<ArrayBuffer>>;
};
const cache = (g.__frontlineVoiceCache ??= new Map());
const pending = (g.__frontlineVoicePending ??= new Map());

class VoiceProviderError extends Error {}

const voiceKey = () => process.env.ELEVENLABS_API_KEY || process.env.ELEVENLABS_KEY;

export async function GET() {
  return NextResponse.json({ enabled: Boolean(voiceKey()) });
}

export async function POST(req: Request) {
  const key = voiceKey();
  if (!key) return fail(503, "voice is not configured");

  const b = await body(req);
  if (typeof b.caseId !== "string" || !b.caseId) return fail(400, "caseId is required");
  if (b.seq !== undefined && !Number.isInteger(b.seq)) return fail(400, "seq must be an integer");
  const c = await getStore().getCase(b.caseId);
  if (!c) return fail(404, `no case ${b.caseId}`);

  const message = b.seq === undefined
    ? c.messages.findLast((m) => m.from === "agent")
    : c.messages.find((m) => m.from === "agent" && m.seq === b.seq);
  if (!message) return fail(404, "no agent message to speak");
  if (message.text.length > 600) return fail(413, "message is too long to speak");

  const voice = process.env.ELEVENLABS_VOICE_ID || "EXAVITQu4vr4xnSDxMaL";
  const model = process.env.ELEVENLABS_MODEL || "eleven_flash_v2_5";
  const cacheKey = `${c.id}:${message.seq}:${voice}:${model}:${message.text.length}`;
  const previous = cache.get(cacheKey);
  let bytes: ArrayBuffer;
  let cacheStatus: "hit" | "miss" = "hit";
  if (previous?.text === message.text && previous.lang === message.lang) {
    bytes = previous.bytes;
  } else {
    const pendingKey = JSON.stringify([cacheKey, message.lang, message.text]);
    let request = pending.get(pendingKey);
    if (!request) {
      cacheStatus = "miss";
      request = (async () => {
        try {
          const response = await fetch(
            `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
            {
              method: "POST",
              headers: { "xi-api-key": key, "content-type": "application/json" },
              body: JSON.stringify({ text: message.text, model_id: model, language_code: message.lang }),
              signal: AbortSignal.timeout(15000),
            },
          );
          if (!response.ok) throw new VoiceProviderError(String(response.status));
          return await response.arrayBuffer();
        } catch (e) {
          if (e instanceof VoiceProviderError) throw e;
          throw new VoiceProviderError(e instanceof Error && e.name === "TimeoutError" ? "timeout" : "request failed");
        }
      })();
      pending.set(pendingKey, request);
    }
    try {
      bytes = await request;
      cache.delete(cacheKey);
      cache.set(cacheKey, { text: message.text, lang: message.lang, bytes });
      if (cache.size > 60) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
    } catch (e) {
      return fail(502, `voice provider failed (${e instanceof VoiceProviderError ? e.message : "request failed"})`);
    } finally {
      if (pending.get(pendingKey) === request) pending.delete(pendingKey);
    }
  }
  return new Response(bytes, {
    headers: {
      "content-type": "audio/mpeg",
      "cache-control": "private, max-age=3600",
      "x-voice-cache": cacheStatus,
    },
  });
}
