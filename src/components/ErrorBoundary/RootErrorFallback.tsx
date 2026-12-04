import type { ErrorFallbackProps } from "./ErrorBoundary";
import { getErrorMessage } from "./getErrorMessage";

/**
 * Last-resort fallback rendered above all providers, so it must not use
 * Mantine or any context: plain elements styled by `.root-error` in index.css.
 * It reloads the page, because the failure may be in provider initialisation.
 */
export const RootErrorFallback = ({ error }: ErrorFallbackProps) => (
  <div className="root-error" role="alert">
    <h1>Something went wrong</h1>
    <p>{getErrorMessage(error)}</p>
    <button type="button" onClick={() => window.location.reload()}>
      Try again
    </button>
  </div>
);
