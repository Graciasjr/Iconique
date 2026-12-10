import { describe, expect, it } from "vitest"

import worker, { type Env } from "./index"

const assets = { fetch: async () => new Response("app") } as unknown as Fetcher
// Nothing listens there: the registry is unavailable.
const env: Env = { ASSETS: assets, POCKETBASE_URL: "http://127.0.0.1:9" }
const get = (path: string) =>
  worker.fetch(new Request(`https://iconique.test${path}`) as never, env)

describe("worker", () => {
  it("answers its health with the version, readable from anywhere", async () => {
    const response = await get("/api/health")
    expect(await response.json()).toEqual({ ok: true, version: expect.any(String) })
    expect(response.headers.get("access-control-allow-origin")).toBe("*")
  })

  it("keeps /r/ and /api/ for itself; the rest is the app", async () => {
    expect((await get("/r/star.json")).status).toBe(502)
    expect((await get("/api/nothing")).status).toBe(404)
    expect(await (await get("/icons/star")).text()).toBe("app")
  })
})
