import { Loader2 } from "lucide-react";

const LoadingScreen = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50"
    >
      <div className="text-center space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" aria-hidden="true" />
        <p className="text-lg font-medium text-muted-foreground">Loading...</p>
        <span className="sr-only">Loading, please wait</span>
      </div>
    </div>
  );
};

export default LoadingScreen;
