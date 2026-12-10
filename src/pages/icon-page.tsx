import { useMutation } from "@tanstack/react-query"
import { ArrowLeft, Moon, Sun, Upload } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router"
import { toast } from "sonner"

import { CodeLine } from "@/components/copy-button"
import { IconPreview } from "@/components/icon-preview"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { updateIcon, type Icon } from "@/lib/icons"
import { refreshAll, useIcon } from "@/lib/queries"
import { installCommand, registriesSnippet, registryOrigin, urlInstallCommand } from "@/lib/registry-url"
import { useSession } from "@/lib/session"
import { toComponent } from "@/svg/component"
import { processSvg } from "@/svg/pipeline"
import { NotFoundPage } from "./not-found-page"

const SIZES = [16, 20, 24, 32, 48]

/** One icon: preview, install commands, its code, its versions; editors change its details. */
export function IconPage() {
  const { name = "" } = useParams()
  const [search, setSearch] = useSearchParams()
  const query = useIcon(name)
  const { editor } = useSession()
  const [dark, setDark] = useState(false)
  const [stroke, setStroke] = useState<number | null>(null)

  const data = query.data
  const shownVersion = Number(search.get("v")) || data?.icon.latest
  const version = data?.versions.find((v) => v.version === shownVersion) ?? data?.versions[0]
  // What it installs as: the stored SVG through the pipeline again, as the registry serves it.
  const processed = useMemo(() => (version ? processSvg(version.svg) : null), [version])
  const code = useMemo(
    () =>
      processed && data && version
        ? toComponent({ name: data.icon.name, version: version.version, url: `${registryOrigin()}/icons/${data.icon.name}`, ...processed })
        : "",
    [processed, data, version]
  )

  if (query.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (query.isError) return <p className="text-sm text-destructive">This icon couldn't be loaded.</p>
  if (!data || !version || !processed) return <NotFoundPage what="icon" />
  const { icon } = data
  const strokeWidth = stroke ?? processed.strokeWidth ?? undefined

  return (
    <div className="flex flex-col gap-8">
      <Link to="/" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Icons
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
            {icon.label}
            {icon.deprecated && <Badge variant="destructive">Deprecated</Badge>}
          </h1>
          <p className="font-mono text-sm text-muted-foreground">
            @iconique/{icon.name} · {icon.style} · v{version.version}
            {version.version !== icon.latest && ` (latest: v${icon.latest})`}
          </p>
          {icon.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {icon.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        {editor && (
          <Button asChild variant="outline" size="sm">
            <Link to={`/import?name=${icon.name}`}>
              <Upload /> Publish a new version
            </Link>
          </Button>
        )}
      </div>

      <section aria-label="Preview" className="flex flex-col gap-4">
        <div
          data-preview-surface
          className={`flex flex-wrap items-end gap-8 rounded-xl border p-8 ${dark ? "dark bg-neutral-950 text-neutral-50" : "bg-background text-foreground"}`}
        >
          {SIZES.map((size) => (
            <div key={size} className="flex flex-col items-center gap-2">
              <IconPreview svg={processed.svg} strokeWidth={strokeWidth} size={size} label={size === 24 ? icon.label : undefined} />
              <span className="text-xs text-muted-foreground">{size}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-6">
          {processed.strokeWidth !== null && (
            <div className="flex items-center gap-3">
              <Label htmlFor="stroke">Stroke</Label>
              <input
                id="stroke"
                type="range"
                min={0.5}
                max={3}
                step={0.25}
                value={strokeWidth}
                onChange={(event) => setStroke(Number(event.target.value))}
              />
              <span className="w-10 font-mono text-xs tabular-nums">{strokeWidth}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Sun className="size-4 text-muted-foreground" />
            <Switch checked={dark} onCheckedChange={setDark} aria-label="Dark background" />
            <Moon className="size-4 text-muted-foreground" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-label="Install">
        <h2 className="text-lg font-semibold">Install</h2>
        <CodeLine code={urlInstallCommand(icon.name)} label="Copy the command" />
        <p className="text-sm text-muted-foreground">
          Or add the registry to your <code className="font-mono">components.json</code> once, then use{" "}
          <code className="font-mono">{installCommand(icon.name)}</code>:
        </p>
        <CodeLine code={registriesSnippet()} label="Copy the registries block" />
      </section>

      <section className="flex flex-col gap-3" aria-label="Code">
        <h2 className="text-lg font-semibold">
          Code <span className="font-mono text-sm font-normal text-muted-foreground">components/icons/{icon.name}.tsx</span>
        </h2>
        <CodeLine code={code} label="Copy the code" />
      </section>

      <section className="flex flex-col gap-3" aria-label="Versions">
        <h2 className="text-lg font-semibold">Versions</h2>
        <ul className="flex flex-col divide-y rounded-lg border">
          {data.versions.map((v) => (
            <li key={v.id} className="flex items-center gap-4 px-4 py-2">
              <IconPreview svg={v.svg} className="size-5" />
              <button
                type="button"
                className={`font-mono text-sm ${v.version === version.version ? "font-semibold" : "text-muted-foreground hover:text-foreground"}`}
                onClick={() => setSearch(v.version === icon.latest ? {} : { v: String(v.version) })}
              >
                v{v.version}
              </button>
              <span className="flex-1 truncate text-sm text-muted-foreground">{v.notes}</span>
              <span className="text-xs text-muted-foreground">{new Date(v.created.replace(" ", "T")).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      </section>

      {editor && <DetailsForm icon={icon} />}
    </div>
  )
}

const listText = (values: string[]) => values.join(", ")
const textList = (text: string) => [...new Set(text.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean))]

/** Editors: label, tags, aliases, deprecation (a new drawing is a new version, from Import). */
function DetailsForm({ icon }: { icon: Icon }) {
  const [label, setLabel] = useState(icon.label)
  const [tags, setTags] = useState(listText(icon.tags))
  const [aliases, setAliases] = useState(listText(icon.aliases))
  const [deprecated, setDeprecated] = useState(icon.deprecated)
  const save = useMutation({
    mutationFn: () => updateIcon(icon.id, { label: label.trim(), tags: textList(tags), aliases: textList(aliases), deprecated }),
    onSuccess: () => {
      toast.success("Saved")
      void refreshAll()
    },
    onError: (error) => toast.error(error.message),
  })
  return (
    <section className="flex max-w-xl flex-col gap-4" aria-label="Details">
      <h2 className="text-lg font-semibold">Details</h2>
      <div className="grid gap-1.5">
        <Label htmlFor="label">Label</Label>
        <Input id="label" value={label} maxLength={120} onChange={(event) => setLabel(event.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="tags">Tags (comma separated)</Label>
        <Input id="tags" value={tags} onChange={(event) => setTags(event.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="aliases">Aliases (comma separated)</Label>
        <Input id="aliases" value={aliases} onChange={(event) => setAliases(event.target.value)} />
      </div>
      <div className="flex items-center gap-2">
        <Switch id="deprecated" checked={deprecated} onCheckedChange={setDeprecated} />
        <Label htmlFor="deprecated">Deprecated (hidden from the catalog; installed copies keep working)</Label>
      </div>
      <Button className="w-fit" disabled={!label.trim() || save.isPending} onClick={() => save.mutate()}>
        Save
      </Button>
    </section>
  )
}
