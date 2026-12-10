import { Search } from "lucide-react"
import { useMemo, useState } from "react"
import { Link } from "react-router"

import { IconPreview } from "@/components/icon-preview"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { matches, type Icon } from "@/lib/icons"
import { useIcons, usePacks } from "@/lib/queries"
import { CodeLine } from "@/components/copy-button"
import { installCommand } from "@/lib/registry-url"

type StyleFilter = "all" | Icon["style"]

/** Every icon: search (name, label, tags, aliases), style, pack. */
export function CatalogPage() {
  const icons = useIcons()
  const packs = usePacks()
  const [query, setQuery] = useState("")
  const [style, setStyle] = useState<StyleFilter>("all")
  const [pack, setPack] = useState<string>("all")
  const shown = useMemo(() => {
    const members = pack === "all" ? null : new Set(packs.data?.find((p) => p.name === pack)?.icons ?? [])
    return (icons.data ?? []).filter(
      (icon) => !icon.deprecated && (style === "all" || icon.style === style) && (!members || members.has(icon.id)) && matches(icon, query)
    )
  }, [icons.data, packs.data, query, style, pack])

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Icons for shadcn/ui projects</h1>
        <p className="text-muted-foreground">Every icon installs into your repository with the shadcn CLI, as code you own.</p>
        <div className="mt-2 w-full max-w-md">
          <CodeLine code={installCommand("star")} label="Copy the command" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-72">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search icons"
            placeholder="Search icons"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        <ToggleGroup type="single" variant="outline" size="sm" value={style} onValueChange={(value) => value && setStyle(value as StyleFilter)} aria-label="Style">
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="outline">Outline</ToggleGroupItem>
          <ToggleGroupItem value="solid">Solid</ToggleGroupItem>
        </ToggleGroup>
        {(packs.data?.length ?? 0) > 0 && (
          <select
            aria-label="Pack"
            value={pack}
            onChange={(event) => setPack(event.target.value)}
            className="h-8 rounded-md border bg-background px-2 text-sm"
          >
            <option value="all">All packs</option>
            {packs.data!.map((p) => (
              <option key={p.id} value={p.name}>
                {p.label}
              </option>
            ))}
          </select>
        )}
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {icons.isPending ? "Loading…" : `${shown.length} icon${shown.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {icons.isError && <p className="text-sm text-destructive">The icons couldn't be loaded.</p>}
      {icons.isSuccess && icons.data.length === 0 && <p className="text-sm text-muted-foreground">The catalog is empty for now.</p>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2" aria-label="Icons">
        {shown.map((icon) => (
          <li key={icon.id}>
            <Link
              to={`/icons/${icon.name}`}
              className="flex h-28 flex-col items-center justify-center gap-3 rounded-lg border p-2 text-center hover:bg-muted"
            >
              <IconPreview svg={icon.svg} className="size-7" />
              <span className="w-full truncate text-xs text-muted-foreground">{icon.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
