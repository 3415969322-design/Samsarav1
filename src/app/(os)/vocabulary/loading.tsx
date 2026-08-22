import { Skeleton } from "@/components/ui/skeleton";

export default function VocabularyLoading() {
  return <div className="space-y-5"><Skeleton className="h-36 w-full rounded-xl" /><Skeleton className="h-11 w-full rounded-lg" /><div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-72 w-full rounded-xl" /><Skeleton className="h-72 w-full rounded-xl" /></div></div>;
}
