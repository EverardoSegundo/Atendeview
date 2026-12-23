export function lostReasonError(status: "OPEN" | "WON" | "LOST", reason?: string) {
  return status === "LOST" && (reason?.trim().length ?? 0) < 3 ? "Informe o motivo da perda (mínimo 3 caracteres)" : null;
}
export function isStale(lastActivityAt: Date, now = new Date(), days = 7) {
  return lastActivityAt.getTime() <= now.getTime() - days * 86_400_000;
}
