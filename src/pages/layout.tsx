import { LogIn, LogOut, ShieldCheck } from "lucide-react"
import { NavLink, Outlet } from "react-router"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { signIn, signOut, useSession } from "@/lib/session"

const link = ({ isActive }: { isActive: boolean }) =>
  cn("rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:text-foreground", isActive && "bg-muted text-foreground")

export function Layout() {
  const { user, editor } = useSession()
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background/90 px-6 backdrop-blur">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight">Iconique</span>
            <span className="text-xs text-muted-foreground">v{__ICONIQUE_VERSION__}</span>
          </NavLink>
          <nav className="flex items-center gap-1" aria-label="Main">
            <NavLink to="/" end className={link}>
              Icons
            </NavLink>
            <NavLink to="/packs" className={link}>
              Packs
            </NavLink>
            {editor && (
              <NavLink to="/import" className={link}>
                Import
              </NavLink>
            )}
          </nav>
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
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10">
        <Outlet />
      </main>
    </div>
  )
}
