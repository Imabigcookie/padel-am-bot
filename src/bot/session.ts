export interface SessionData {
  finishGameId?: string;
  pendingScoreGameId?: string;
}

export function getInitialSession(): SessionData {
  return {};
}
