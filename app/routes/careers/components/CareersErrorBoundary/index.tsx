import { useRevalidator, useRouteError } from "react-router";
import { RouteErrorBoundary } from "~/components";

export default function CareersErrorBoundary() {
  const error = useRouteError(),
    revalidator = useRevalidator();

  // A network TypeError (dropped connection mid-submit) needs a reload so the
  // draft-restoring form remounts; loader errors just revalidate.
  const handleRetry = () => {
    if (error instanceof TypeError) {
      window.location.reload();
    } else {
      void revalidator.revalidate();
    }
  };

  return <RouteErrorBoundary onRetry={handleRetry} />;
}
