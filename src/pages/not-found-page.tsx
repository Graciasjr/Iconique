import { Link } from "react-router"

export function NotFoundPage({ what = "page" }: { what?: string }) {
  return (
    <div className="flex flex-col items-start gap-2 py-20">
      <h1 className="text-2xl font-semibold">No such {what}</h1>
      <Link to="/" className="text-sm text-muted-foreground underline underline-offset-4">
        Back to the icons
      </Link>
    </div>
  )
}
