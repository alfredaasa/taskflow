import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <main className="centered">
      <div style={{ textAlign: "center" }}>
        <h1>Page not found</h1>
        <p>
          <Link to="/">Back to your boards</Link>
        </p>
      </div>
    </main>
  );
}
