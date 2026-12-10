import { ClipboardPaste, FileUp, Trash2 } from "lucide-react"
import { useRef, useState, type DragEvent } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"

import { IconPreview } from "@/components/icon-preview"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { publishIcon } from "@/lib/icons"
import { refreshAll, useIcons } from "@/lib/queries"
import { useSession } from "@/lib/session"
import { nameError, toName } from "@/svg/names"
import { processSvg, type ProcessedSvg } from "@/svg/pipeline"

type Draft = {
  key: number
  source: string
  name: string
  label: string
  tags: string
  notes: string
  result: ProcessedSvg | null
  error: string | null
  publishing: boolean
}

let drafts = 0

const labelOf = (name: string) => name.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase())

function draftOf(source: string, name: string): Draft {
  let result: ProcessedSvg | null = null
  let error: string | null = null
  try {
    result = processSvg(source)
  } catch (cause) {
    error = (cause as Error).message
  }
  return { key: ++drafts, source, name, label: labelOf(name), tags: "", notes: "", result, error, publishing: false }
}

/** Editors: SVG files dropped, picked or pasted (Figma: Copy as SVG) → checked, named, published. */
export function ImportPage() {
  const { user, editor } = useSession()
  const [search] = useSearchParams()
  const icons = useIcons()
  const [items, setItems] = useState<Draft[]>([])
  const [pasted, setPasted] = useState("")
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const fixedName = search.get("name")

  if (!user) return <p className="text-sm text-muted-foreground">Sign in to import icons.</p>
  if (editor === null) return <p className="text-sm text-muted-foreground">Loading…</p>
  if (!editor) return <p className="text-sm text-muted-foreground">Only Iconique editors import icons.</p>

  const add = (sources: { source: string; name: string }[]) =>
    setItems((current) => [...current, ...sources.map(({ source, name }) => draftOf(source, fixedName ?? toName(name)))])
  const readFiles = async (files: FileList | File[]) => {
    const svgs = [...files].filter((file) => file.name.toLowerCase().endsWith(".svg") || file.type === "image/svg+xml")
    if (svgs.length < files.length) toast.warning("Only .svg files are imported.")
    add(await Promise.all(svgs.map(async (file) => ({ source: await file.text(), name: file.name }))))
  }
  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setOver(false)
    void readFiles(event.dataTransfer.files)
  }
  const update = (key: number, patch: Partial<Draft>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))
  const remove = (key: number) => setItems((current) => current.filter((item) => item.key !== key))
  const existing = (name: string) => icons.data?.find((icon) => icon.name === name)

  const publish = async (item: Draft) => {
    if (!item.result) return
    update(item.key, { publishing: true })
    const current = existing(item.name)
    try {
      const published = await publishIcon({
        name: item.name,
        svg: item.result.svg,
        notes: item.notes.trim(),
        // A new version keeps the icon's details (edited on its page).
        ...(!current && {
          label: item.label.trim(),
          style: item.result.style,
          tags: item.tags.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean),
        }),
      })
      toast.success(`${published.name} v${published.version} published`)
      remove(item.key)
      void refreshAll()
    } catch (error) {
      toast.error((error as Error).message)
      update(item.key, { publishing: false })
    }
  }
  const ready = (item: Draft) => !!item.result && !nameError(item.name) && (!!existing(item.name) || !!item.label.trim())

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold tracking-tight">Import</h1>
        <p className="text-muted-foreground">
          {fixedName ? (
            <>
              A new version of <Link to={`/icons/${fixedName}`} className="font-mono underline underline-offset-4">{fixedName}</Link>.
            </>
          ) : (
            "SVG files from Figma, Illustrator or anywhere: each one is cleaned, put on the 24 × 24 grid and colored with currentColor."
          )}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div
          data-drop-zone
          onDragOver={(event) => {
            event.preventDefault()
            setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={`flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center ${over ? "border-primary bg-primary/5" : ""}`}
        >
          <FileUp className="size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Drop SVG files here</p>
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
            Choose files
          </Button>
          <input
            ref={input}
            type="file"
            accept=".svg,image/svg+xml"
            multiple
            hidden
            aria-label="SVG files"
            onChange={(event) => {
              if (event.target.files) void readFiles(event.target.files)
              event.target.value = ""
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="paste">Or paste an SVG (Figma: right-click → Copy as → Copy as SVG)</Label>
          <Textarea
            id="paste"
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder="<svg …>…</svg>"
            className="min-h-28 font-mono text-xs"
          />
          <Button
            variant="outline"
            size="sm"
            className="w-fit"
            disabled={!pasted.trim()}
            onClick={() => {
              add([{ source: pasted, name: fixedName ?? "icon" }])
              setPasted("")
            }}
          >
            <ClipboardPaste /> Add
          </Button>
        </div>
      </div>

      {items.length > 0 && (
        <section className="flex flex-col gap-4" aria-label="To publish">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              To publish <span className="text-muted-foreground">({items.length})</span>
            </h2>
            <Button
              disabled={!items.some(ready)}
              onClick={async () => {
                // One after the other: two drafts of one icon become two versions.
                for (const item of items.filter(ready)) await publish(item)
              }}
            >
              Publish all
            </Button>
          </div>
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const current = existing(item.name)
              const error = nameError(item.name)
              return (
                <li key={item.key} data-draft className="flex flex-wrap gap-6 rounded-xl border p-4">
                  <div className="flex gap-4">
                    <figure className="flex flex-col items-center gap-1">
                      {/* The source as an image: an image never runs anything. */}
                      <img
                        alt=""
                        src={`data:image/svg+xml,${encodeURIComponent(item.source)}`}
                        className="size-16 rounded-md border object-contain p-2"
                      />
                      <figcaption className="text-xs text-muted-foreground">Source</figcaption>
                    </figure>
                    <figure className="flex flex-col items-center gap-1">
                      <div className="flex size-16 items-center justify-center rounded-md border">
                        {item.result && <IconPreview svg={item.result.svg} className="size-10" label={`${item.name} preview`} />}
                      </div>
                      <figcaption className="text-xs text-muted-foreground">Icon</figcaption>
                    </figure>
                  </div>
                  <div className="flex min-w-72 flex-1 flex-col gap-3">
                    {item.error ? (
                      <p role="alert" className="text-sm text-destructive">
                        {item.error}
                      </p>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="grid gap-1.5">
                            <Label htmlFor={`name-${item.key}`}>Name</Label>
                            <Input
                              id={`name-${item.key}`}
                              value={item.name}
                              disabled={!!fixedName}
                              aria-invalid={!!error}
                              onChange={(event) => update(item.key, { name: event.target.value.trim() })}
                              className="font-mono"
                            />
                            <p className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}>
                              {error ?? (current ? `New version of ${current.label}: v${current.latest + 1}` : "New icon: v1")}
                            </p>
                          </div>
                          <div className="grid gap-1.5">
                            <Label htmlFor={`label-${item.key}`}>Label</Label>
                            <Input
                              id={`label-${item.key}`}
                              value={current ? current.label : item.label}
                              disabled={!!current}
                              onChange={(event) => update(item.key, { label: event.target.value })}
                            />
                          </div>
                          {!current && (
                            <div className="grid gap-1.5">
                              <Label htmlFor={`tags-${item.key}`}>Tags (comma separated)</Label>
                              <Input id={`tags-${item.key}`} value={item.tags} onChange={(event) => update(item.key, { tags: event.target.value })} />
                            </div>
                          )}
                          <div className="grid gap-1.5">
                            <Label htmlFor={`notes-${item.key}`}>Notes</Label>
                            <Input id={`notes-${item.key}`} value={item.notes} maxLength={500} onChange={(event) => update(item.key, { notes: event.target.value })} />
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="secondary">{item.result!.style}</Badge>
                          {item.result!.strokeWidth !== null && <Badge variant="outline">stroke {item.result!.strokeWidth}</Badge>}
                        </div>
                        {item.result!.warnings.length > 0 && (
                          <ul className="list-disc pl-5 text-xs text-amber-700 dark:text-amber-400" aria-label="Warnings">
                            {item.result!.warnings.map((warning) => (
                              <li key={warning}>{warning}</li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button size="sm" disabled={!ready(item) || item.publishing} onClick={() => void publish(item)}>
                      Publish
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(item.key)} aria-label={`Remove ${item.name}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
