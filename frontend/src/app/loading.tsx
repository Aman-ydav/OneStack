import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-subtle">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  );
}
