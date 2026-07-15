import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Toaster } from "@/components/ui/toaster";
import { router } from "./Router";
import { RouterProvider } from "react-router-dom";
import { configureABTesting } from "@/lib/abTesting";

const queryClient = new QueryClient();

// Register a default sink for A/B exposure/conversion events. In development
// they are logged; in production they are left on the `window` `ab:event`
// channel for a downstream analytics forwarder to consume.
if (import.meta.env.DEV) {
  configureABTesting({
    onEvent: (event) =>
      console.debug(
        `[ab] ${event.type} · ${event.experimentId}=${event.variantId}` +
          (event.goal ? ` · goal=${event.goal}` : ""),
        event,
      ),
  });
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;