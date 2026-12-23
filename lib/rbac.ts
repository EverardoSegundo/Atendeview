type U = { id: string; role: string; teamId: string | null };
/** Filtro aplicado no servidor a toda consulta de clientes. Nega por padrão. */
export function customerScope(u: U) {
  switch (u.role) {
    case "MASTER": return {};
    case "MANAGER": return { teamId: u.teamId ?? "nenhuma" };
    case "AGENT": return { agentId: u.id };
    case "ADMINISTRATIVE": return { roles: { hasSome: ["TENANT" as const, "OWNER" as const] } };
    default: return { id: "nenhum" };
  }
}

/** Filtro de negócios por perfil. Nega por padrão. */
export function dealScope(u: U) {
  switch (u.role) {
    case "MASTER": return {};
    case "MANAGER": return { teamId: u.teamId ?? "nenhuma" };
    case "AGENT": return { agentId: u.id };
    default: return { id: "nenhum" };
  }
}
