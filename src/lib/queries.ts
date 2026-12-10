import { QueryClient, useQuery } from "@tanstack/react-query"

import { fetchIcon, fetchIcons, fetchPacks } from "./icons"

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } })

export const keys = { icons: ["icons"] as const, icon: (name: string) => ["icon", name] as const, packs: ["packs"] as const }

export const useIcons = () => useQuery({ queryKey: keys.icons, queryFn: fetchIcons })
export const useIcon = (name: string) => useQuery({ queryKey: keys.icon(name), queryFn: () => fetchIcon(name) })
export const usePacks = () => useQuery({ queryKey: keys.packs, queryFn: fetchPacks })

/** After a change: the lists and pages read again. */
export const refreshAll = () => queryClient.invalidateQueries()
