import { LogIn, LogOut, ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { signIn, signOut, useSession } from "@/lib/session"

/** V0.1 lot A: the shell. The catalog, icon pages and import come in lot C. */
export function App() {
  const { user, editor } = useSession()
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b px-6">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tracking-tight">Iconique</span>
          <span className="text-xs text-muted-foreground">v{__ICONIQUE_VERSION__}</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              {editor && (
                <Badge variant="secondary">
                  <ShieldCheck /> Editor
                </Badge>
              )}
              <span className="text-sm text-muted-foreground">{String(user.name || user.email)}</span>
              <Button variant="ghost" size="sm" onClick={signOut}>
                <LogOut /> Sign out
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => void signIn()}>
              <LogIn /> Sign in with Google
            </Button>
          )}
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-2 px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Icons for shadcn/ui projects</h1>
        <p className="text-muted-foreground">
          Every icon installs into your repository with the shadcn CLI, as code you own.
        </p>
        <pre className="mt-4 w-fit rounded-lg border bg-muted px-4 py-3 font-mono text-sm">npx shadcn add @iconique/star</pre>
        <p className="mt-10 text-sm text-muted-foreground">The catalog is empty for now.</p>
      </main>
    </div>
  )
}
