import { Link, Outlet } from "react-router";

export function Layout() {
  return (
    <>
      <header className="app-header">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" />
          TaskFlow
        </Link>
      </header>
      <Outlet />
    </>
  );
}
