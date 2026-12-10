/** Where this registry is served (the Worker's origin, the app's too). */
export const registryOrigin = () => window.location.origin

export const installCommand = (name: string) => `npx shadcn add @iconique/${name}`
export const urlInstallCommand = (name: string) => `npx shadcn add ${registryOrigin()}/r/${name}.json`
/** What a project adds to its components.json once, for `@iconique/…`. */
export const registriesSnippet = () =>
  JSON.stringify({ registries: { "@iconique": `${registryOrigin()}/r/{name}.json` } }, null, 2)
