import { RouteErrorBoundary } from "~/components";

/**
 * Route-level boundary for the contact page. A dropped connection during a
 * fetcher submission throws here instead of taking down the whole app; the
 * layout (header/footer) and the saved form draft survive, and reloading
 * restores the user's input.
 */
export default function ContactErrorBoundary() {
  return <RouteErrorBoundary offlineHint />;
}
