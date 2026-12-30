import { Loader2 } from "lucide-react";

export function Spinner({ className = "h-5 w-5 text-indigo-600" }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export function PageLoader({ label = "Loading workspace..." }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-stone-500">
      <Spinner className="h-6 w-6 text-indigo-600" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
