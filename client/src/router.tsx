import { createBrowserRouter } from "react-router";
import { RedirectIfAuthenticated, RequireAuth } from "./auth/RequireAuth";
import { Layout } from "./components/Layout";
import { AuthPage } from "./pages/AuthPage";
import { BoardsPage } from "./pages/BoardsPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export const routes = [
  {
    element: <Layout />,
    children: [
      {
        path: "/",
        element: (
          <RequireAuth>
            <BoardsPage />
          </RequireAuth>
        ),
      },
      {
        path: "/login",
        element: (
          <RedirectIfAuthenticated>
            <AuthPage mode="login" />
          </RedirectIfAuthenticated>
        ),
      },
      {
        path: "/register",
        element: (
          <RedirectIfAuthenticated>
            <AuthPage mode="register" />
          </RedirectIfAuthenticated>
        ),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
