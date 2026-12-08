import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6">
      <Skeleton className="h-12 w-48" rounded="pill" />
      <Skeleton className="h-32 w-full" rounded="lg" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-40 w-full" rounded="lg" />
        <Skeleton className="h-40 w-full" rounded="lg" />
        <Skeleton className="h-40 w-full" rounded="lg" />
      </div>
    </main>
  );
}
