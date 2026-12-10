import { useEffect, useState, useSyncExternalStore } from "react"
import type { RecordModel } from "pocketbase"

import { isEditor, pb } from "./pocketbase"

const subscribe = (onChange: () => void) => pb.authStore.onChange(onChange)

// The SDK's local store parses its record anew at each read: one object per session, as React needs.
let snapshot: { token: string; record: RecordModel | null } = { token: "", record: null }
const getRecord = () => {
  const token = pb.authStore.isValid ? pb.authStore.token : ""
  if (token !== snapshot.token) snapshot = { token, record: token ? pb.authStore.record : null }
  return snapshot.record
}

/** The signed-in account (null when signed out), and whether it is an Iconique editor (null while unknown). */
export function useSession(): { user: RecordModel | null; editor: boolean | null } {
  const user = useSyncExternalStore(subscribe, getRecord)
  const [editor, setEditor] = useState<{ userId: string; value: boolean } | null>(null)
  useEffect(() => {
    if (!user) return
    let current = true
    isEditor(user.id).then(
      (value) => current && setEditor({ userId: user.id, value }),
      () => current && setEditor({ userId: user.id, value: false })
    )
    return () => {
      current = false
    }
  }, [user])
  return { user, editor: user ? (editor?.userId === user.id ? editor.value : null) : false }
}

export const signIn = () => pb.collection("users").authWithOAuth2({ provider: "google" })
export const signOut = () => pb.authStore.clear()
