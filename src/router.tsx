import { createBrowserRouter } from "react-router"

import { CatalogPage } from "@/pages/catalog-page"
import { Layout } from "@/pages/layout"
import { NotFoundPage } from "@/pages/not-found-page"
import { PackPage, PacksPage } from "@/pages/packs-page"

// The icon page and the import run SVGO (the pipeline): loaded when opened, not with the catalog.
export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <CatalogPage /> },
      { path: "icons/:name", lazy: () => import("@/pages/icon-page").then((module) => ({ Component: module.IconPage })) },
      { path: "import", lazy: () => import("@/pages/import-page").then((module) => ({ Component: module.ImportPage })) },
      { path: "packs", element: <PacksPage /> },
      { path: "packs/:name", element: <PackPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])
