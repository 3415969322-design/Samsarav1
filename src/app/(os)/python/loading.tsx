import { Skeleton } from "@/components/ui/skeleton";

export default function PythonLabLoading() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="rounded-xl border border-line bg-panel p-5 shadow-sm sm:p-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-4 h-9 w-full max-w-xl" />
        <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
      </section>
      <section className="grid gap-4 xl:grid-cols-[minmax(19rem,0.78fr)_minmax(0,1.45fr)]">
        <Skeleton className="h-[34rem] rounded-xl" />
        <Skeleton className="h-[42rem] rounded-xl" />
      </section>
    </div>
  );
}
