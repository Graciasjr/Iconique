import PocketBase from "pocketbase"

/** The shared PocketBase (Octogone's instance): same accounts, Iconique's collections are `iconique_*`. */
export const POCKETBASE_URL = import.meta.env.VITE_POCKETBASE_URL ?? "http://127.0.0.1:8090"

export const pb = new PocketBase(POCKETBASE_URL)
pb.autoCancellation(false)

/** Whether an account publishes icons (`iconique_editors`, given from the PocketBase dashboard). */
export async function isEditor(userId: string): Promise<boolean> {
  const editors = await pb.collection("iconique_editors").getList(1, 1, { filter: pb.filter("user = {:userId}", { userId }) })
  return editors.totalItems > 0
}
