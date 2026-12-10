import { test as base, type Page } from "@playwright/test"
import PocketBase, { type RecordModel } from "pocketbase"

import { POCKETBASE_PORT, SUPERUSER } from "../playwright.config"

export { expect } from "@playwright/test"

export const POCKETBASE_URL = `http://127.0.0.1:${POCKETBASE_PORT}`
const PASSWORD = "e2e-password"

const client = () => {
  const pb = new PocketBase(POCKETBASE_URL)
  pb.autoCancellation(false)
  return pb
}

export type Account = {
  pb: PocketBase
  user: RecordModel
  /** Puts the session where the app's SDK keeps it (localStorage), before the page loads. */
  signIn: (page: Page) => Promise<void>
  /** Makes the account an Iconique editor (as the superuser does from the dashboard). */
  makeEditor: () => Promise<void>
}

/** A new account on the e2e instance (password sign-in is on there only). */
export async function newAccount(name = "Test"): Promise<Account> {
  const pb = client()
  const email = `iconique-${crypto.randomUUID()}@iconique.test`
  await pb.collection("users").create({ email, password: PASSWORD, passwordConfirm: PASSWORD, name })
  const { token, record } = await pb.collection("users").authWithPassword(email, PASSWORD)
  return {
    pb,
    user: record,
    signIn: async (page) => {
      await page.addInitScript((auth) => localStorage.setItem("pocketbase_auth", auth), JSON.stringify({ token, record }))
    },
    makeEditor: async () => {
      const superuser = client()
      await superuser.collection("_superusers").authWithPassword(SUPERUSER.email, SUPERUSER.password)
      await superuser.collection("iconique_editors").create({ user: record.id })
    },
  }
}

export const test = base
