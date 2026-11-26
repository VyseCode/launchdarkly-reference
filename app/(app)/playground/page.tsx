import { Evaluator } from "@/components/Evaluator";
import { PageHeader } from "@/components/ui";
import { allEnvironments, listFlags } from "@/lib/queries";
import { requireUserId } from "@/lib/session";

export const metadata = { title: "Evaluator" };

export default async function PlaygroundPage() {
  const userId = await requireUserId();
  const [environments, flags] = await Promise.all([
    allEnvironments(userId),
    listFlags(userId, { limit: "50" }),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="Debug console"
        title="Evaluator"
        description="Send a user context through the same server-side path your SDK would use."
      />
      <Evaluator
        environments={environments}
        flagKeys={flags.items.map((flag) => flag.key)}
      />
    </>
  );
}
