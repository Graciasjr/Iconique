import { createBrowserRouter } from "react-router"

import { CatalogPage } from "@/pages/catalog-page"
import { IconPage } from "@/pages/icon-page"
import { ImportPage } from "@/pages/import-page"
import { Layout } from "@/pages/layout"
import { NotFoundPage } from "@/pages/not-found-page"
import { PackPage, PacksPage } from "@/pages/packs-page"

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <CatalogPage /> },
      { path: "icons/:name", element: <IconPage /> },
      { path: "import", element: <ImportPage /> },
      { path: "packs", element: <PacksPage /> },
      { path: "packs/:name", element: <PackPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])
