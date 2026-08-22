import { PythonLabWorkspace } from "@/features/python-lab/python-lab-workspace";
import { getPythonLabProgress } from "@/features/python-lab/queries";
import { requireSession } from "@/lib/auth/server";

export default async function PythonLabPage() {
  const session = await requireSession();
  const progress = await getPythonLabProgress(session.userId);

  return <PythonLabWorkspace initialProgress={progress} />;
}
