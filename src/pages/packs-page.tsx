import { useMutation } from "@tanstack/react-query"
import { ArrowLeft, Plus, Search, Trash2 } from "lucide-react"
import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { CodeLine } from "@/components/copy-button"
import { IconPreview } from "@/components/icon-preview"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createPack, deletePack, matches, updatePack, type Pack } from "@/lib/icons"
import { refreshAll, useIcons, usePacks } from "@/lib/queries"
import { urlInstallCommand } from "@/lib/registry-url"
import { useSession } from "@/lib/session"
import { nameError, toName } from "@/svg/names"
import { NotFoundPage } from "./not-found-page"

/** Every pack (a set of icons installed together); editors create them. */
export function PacksPage() {
  const packs = usePacks()
  const icons = useIcons()
  const { editor } = useSession()
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Packs</h1>
        <p className="text-muted-foreground">Icons installed together, with one command.</p>
      </div>
      {editor && <NewPack />}
      {packs.isSuccess && packs.data.length === 0 && <p className="text-sm text-muted-foreground">No pack yet.</p>}
      <ul className="grid gap-3 md:grid-cols-2" aria-label="Packs">
        {packs.data?.map((pack) => (
          <li key={pack.id}>
            <Link to={`/packs/${pack.name}`} className="flex flex-col gap-3 rounded-xl border p-4 hover:bg-muted">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{pack.label}</span>
                <span className="text-xs text-muted-foreground">
                  {pack.icons.length} icon{pack.icons.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="flex gap-2">
                {(icons.data ?? [])
                  .filter((icon) => pack.icons.includes(icon.id))
                  .slice(0, 12)
                  .map((icon) => (
                    <IconPreview key={icon.id} svg={icon.svg} className="size-5" />
                  ))}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function NewPack() {
  const navigate = useNavigate()
  const [label, setLabel] = useState("")
  const [name, setName] = useState<string | null>(null)
  const packName = name ?? toName(label)
  const error = label ? nameError(packName) : null
  const create = useMutation({
    mutationFn: () => createPack({ name: packName, label: label.trim(), description: "", icons: [] }),
    onSuccess: (pack) => {
      void refreshAll()
      void navigate(`/packs/${pack.name}`)
    },
    onError: (cause) => toast.error(cause.message),
  })
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-xl border p-4"
      onSubmit={(event) => {
        event.preventDefault()
        create.mutate()
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="pack-label">New pack</Label>
        <Input id="pack-label" placeholder="Assistant PME" value={label} onChange={(event) => setLabel(event.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="pack-name">Name</Label>
        <Input id="pack-name" className="font-mono" value={packName} onChange={(event) => setName(event.target.value.trim())} aria-invalid={!!error} />
      </div>
      <Button type="submit" disabled={!label.trim() || !!error || create.isPending}>
        <Plus /> Create
      </Button>
      {error && <p className="w-full text-xs text-destructive">{error}</p>}
    </form>
  )
}

/** A pack: its icons, its install command; editors add or take out icons, or delete it. */
export function PackPage() {
  const { name = "" } = useParams()
  const packs = usePacks()
  const icons = useIcons()
  const { editor } = useSession()
  const pack = packs.data?.find((p) => p.name === name)
  if (packs.isPending) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (!pack) return <NotFoundPage what="pack" />
  const members = (icons.data ?? []).filter((icon) => pack.icons.includes(icon.id))
  return (
    <div className="flex flex-col gap-8">
      <Link to="/packs" className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Packs
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">{pack.label}</h1>
        <p className="font-mono text-sm text-muted-foreground">
          @iconique/{pack.name} · {members.length} icon{members.length === 1 ? "" : "s"}
        </p>
      </div>
      <CodeLine code={urlInstallCommand(pack.name)} label="Copy the command" />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2" aria-label="Pack icons">
        {members.map((icon) => (
          <li key={icon.id}>
            <Link to={`/icons/${icon.name}`} className="flex h-28 flex-col items-center justify-center gap-3 rounded-lg border p-2 hover:bg-muted">
              <IconPreview svg={icon.svg} className="size-7" />
              <span className="w-full truncate text-center text-xs text-muted-foreground">{icon.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {editor && <PackEditor pack={pack} />}
    </div>
  )
}

function PackEditor({ pack }: { pack: Pack }) {
  const icons = useIcons()
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const shown = useMemo(() => (icons.data ?? []).filter((icon) => matches(icon, query)).slice(0, 60), [icons.data, query])
  const toggle = useMutation({
    mutationFn: (id: string) =>
      updatePack(pack.id, { icons: pack.icons.includes(id) ? pack.icons.filter((other) => other !== id) : [...pack.icons, id] }),
    onSuccess: () => void refreshAll(),
    onError: (cause) => toast.error(cause.message),
  })
  const [confirming, setConfirming] = useState(false)
  const remove = useMutation({
    mutationFn: () => deletePack(pack.id),
    onSuccess: () => {
      void refreshAll()
      void navigate("/packs")
    },
    onError: (cause) => toast.error(cause.message),
  })
  return (
    <section className="flex flex-col gap-4 border-t pt-8" aria-label="Edit pack">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Icons of the pack</h2>
        {/* Two steps: the pack goes for good (its icons stay). */}
        {confirming ? (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
            <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={() => remove.mutate()}>
              <Trash2 /> Delete for good
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirming(true)}>
            <Trash2 /> Delete the pack
          </Button>
        )}
      </div>
      <div className="relative w-72">
        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Find icons to add" placeholder="Find icons" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-8" />
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
        {shown.map((icon) => {
          const inPack = pack.icons.includes(icon.id)
          return (
            <li key={icon.id}>
              <button
                type="button"
                aria-pressed={inPack}
                aria-label={`${inPack ? "Remove" : "Add"} ${icon.name}`}
                onClick={() => toggle.mutate(icon.id)}
                className={`flex h-24 w-full flex-col items-center justify-center gap-2 rounded-lg border p-2 ${inPack ? "border-primary bg-primary/5" : "hover:bg-muted"}`}
              >
                <IconPreview svg={icon.svg} className="size-6" />
                <span className="w-full truncate text-xs text-muted-foreground">{icon.name}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
