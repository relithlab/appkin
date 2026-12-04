export const buildStages = ["prepare", "create", "build", "check"] as const;
export type BuildStage = typeof buildStages[number];
export type BuildProgress = {
  stage: BuildStage;
  completed: BuildStage[];
  lastActivityAt: string;
};

// Internal events map to stable customer-facing milestones; never show raw logs.
export function buildStage(phase: string): BuildStage | undefined {
  if (/building the apk|building your app/i.test(phase)) return "build";
  if (/testing your app|checking .*design|checking the implementation|preparing the approved design scene/i.test(phase)) return "check";
  if (/implementing|implementation checks|app module|app corrections|source plan|repair plan|creating your app/i.test(phase)) return "create";
  if (/preparing .*references|preparing your app/i.test(phase)) return "prepare";
  return undefined;
}

export function advanceBuildProgress(previous: BuildProgress | undefined, phase: string, now: string): BuildProgress | undefined {
  const stage = buildStage(phase);
  if (!stage) return previous;
  const position = buildStages.indexOf(stage);
  const completed = new Set(previous?.completed || []);
  // Later milestones from an earlier implementation pass no longer apply.
  for (const item of completed) if (buildStages.indexOf(item) >= position) completed.delete(item);
  if (previous && buildStages.indexOf(previous.stage) < position) completed.add(previous.stage);
  return { stage, completed: buildStages.filter(item => completed.has(item)), lastActivityAt: now };
}
