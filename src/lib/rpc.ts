import { api } from "./api";

/**
 * Appelle une action de module côté API (POST /rpc/:namespace/:action) : ce sont les
 * server actions de fluid-web, qui valident elles-mêmes leurs arguments.
 */
export async function rpc<T>(
  namespace: string,
  action: string,
  ...args: unknown[]
): Promise<T> {
  const { result } = await api<{ result: T }>(`/rpc/${namespace}/${action}`, {
    method: "POST",
    body: { args },
    timeout: 45_000,
  });
  return result;
}

/** Résultat habituel d'une action : `{ ok }` (+ `error`). Lève si `ok` est faux. */
export async function rpcOk(
  namespace: string,
  action: string,
  ...args: unknown[]
): Promise<void> {
  const result = await rpc<{ ok: boolean; error?: string } | null>(
    namespace,
    action,
    ...args,
  );
  if (result && result.ok === false) throw new Error(result.error ?? "invalid");
}
