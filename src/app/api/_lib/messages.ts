import type { CouncilMessage } from "@contracts/types";

export function messageText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length > 0 && text.length <= 500 ? text : null;
}

export function councilMessage(input: Record<string, unknown>):
  | { value: CouncilMessage; error?: never }
  | { value?: never; error: string } {
  const { kind, sentBy } = input;
  if (kind !== "reminder" && kind !== "scam_warning" && kind !== "note") {
    return { error: "kind must be reminder, scam_warning, or note" };
  }
  const text = messageText(input.text);
  if (text === null) return { error: "text must be a non-empty string of at most 500 characters" };
  if (sentBy !== undefined && sentBy !== "caseworker" && sentBy !== "schedule") {
    return { error: "sentBy must be caseworker or schedule" };
  }
  return { value: { kind, text, sentBy: sentBy ?? "caseworker" } };
}
