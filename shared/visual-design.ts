export type VisualDesignRef = { id: string; sha256: string };
export type VisualVersion = { id: string; prompt: string; sha256: string };
export type VisualDesign = {
  id: string; projectId?: string; outlineRevision?: string; status: "running" | "succeeded" | "failed";
  prompt: string; history: VisualVersion[]; createdAt: string;
  suggestion?: { name: string; summary: string; domain: string };
  estimatedSeconds?: number;
  progress?: { stage: "preparing" | "generating" | "finalizing" | "ready" | "failed"; updatedAt: string };
  approvedAt?: string; error?: string;
};
