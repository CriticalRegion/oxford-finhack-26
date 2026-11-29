// Owner: t2-agent. The agent loop (MASTER_PROMPT.md s8).
import type { TurnRequest, TurnResponse } from "@contracts/types";

export class AgentError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function runTurn(_req: TurnRequest): Promise<TurnResponse> {
  throw new AgentError(501, "agent: not built yet (t2-agent)");
}
