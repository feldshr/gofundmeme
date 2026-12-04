import { createRouter } from "@tanstack/react-router";
import PageNotFound from "./components/PageNotFound/PageNotFound";
import { routeTree } from "./routeTree.gen";
import { queryClient } from "./query/client";

// Create a new router instance
export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  context: {
    queryClient,
  },
  defaultPreload: "intent",
  // Since we're using React Query, we don't want loader calls to ever be stale
  // This will ensure that the loader is always called when the route is preloaded or visited
  defaultPreloadStaleTime: 0,
  defaultNotFoundComponent: PageNotFound,
  scrollRestoration: true,
});

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
