import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { NotFoundPage } from "./pages/NotFoundPage";

export const routes = [
  {
    element: <Layout />,
    children: [
      { path: "/", element: <main className="page">Boards coming soon.</main> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
