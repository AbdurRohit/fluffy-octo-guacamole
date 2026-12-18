import { teamPulse } from "@/ai/features";
import type { TeamStats } from "@/lib/stats";
import { AiCard, AiUnavailable } from "./AiCard";
import { TeamPulseView } from "./TeamPulseView";

/** Server component: streams in behind <Suspense> while the dashboard renders. */
export async function TeamPulseCard({ managerId, stats }: { managerId: string; stats: TeamStats }) {
  const result = await teamPulse({ managerId, stats });

  if (result === null) {
    return (
      <AiCard title="Team pulse" subtitle="What changed this month and who needs attention" testId="team-pulse">
        <AiUnavailable message="No reviews submitted for this month yet, so there is nothing to analyse." />
      </AiCard>
    );
  }
  if (!result.ok) {
    return (
      <AiCard title="Team pulse" subtitle="What changed this month and who needs attention" testId="team-pulse">
        <AiUnavailable message={result.message} />
      </AiCard>
    );
  }
  return (
    <TeamPulseView
      period={stats.period}
      pulse={result.data}
      meta={{ model: result.model, cached: result.cached, generatedAt: result.generatedAt }}
      partial={stats.reviewedCount < stats.teamSize}
      reviewed={stats.reviewedCount}
      teamSize={stats.teamSize}
    />
  );
}
