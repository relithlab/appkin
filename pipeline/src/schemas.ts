import { z } from 'zod';
const S = z.string();
const A = z.array(S);
const Ref = z.object({ app_id: S, feature_id: S });
export const Comparison = z.object({
  tasks: z.array(z.object({ id: S, task: S, sources: z.array(Ref), common: A, differences: A, relationship: z.enum(['duplicate', 'complementary', 'tradeoff', 'hard_conflict', 'insufficient_evidence']), dependencies: A, unknowns: A })),
  conflicts: z.array(z.object({ id: S, question: S, kind: z.enum(['tradeoff', 'hard_conflict']), blocking: z.boolean(), sources: z.array(Ref), options: z.array(z.object({ id: S, behavior: S, benefits: A, costs: A, requires_option_ids: A, incompatible_option_ids: A })) })),
  coverage: A,
});
export const Decisions = z.object({
  chosen_by: z.enum(['claude_proxy', 'openai_proxy', 'codex_proxy', 'user']), selections: z.array(z.object({ conflict_id: S, option_id: S, reason: S, rejected: z.array(z.object({ option_id: S, reason: S })), assumptions: A, sources: z.array(Ref) })),
  global_consistency: z.object({ offline: z.boolean(), features_within_limit: z.boolean(), navigation_within_limit: z.boolean(), compatible: z.boolean(), explanation: S }),
});
const Acceptance = z.object({ id: S, given: S, when: S, then: S });
const Event = z.object({ id: S, trigger: S, action: S, state_change: S, target_page_id: S, error_recovery: S });
export const UnifiedDesign = z.object({
  title: S, status: z.enum(['final', 'draft']), behavior_classification: z.literal('proposed'),
  scope: z.object({ target_users: S, core_tasks: A, included: A, excluded: z.array(z.object({ behavior: S, reason: S })), constraints: A }),
  features: z.array(z.object({ id: S, title: S, task: S, behavior: S, page_ids: A, flow_ids: A, sources: z.array(Ref), proposed_reason: S, acceptance: z.array(Acceptance) })),
  entities: z.array(z.object({ id: S, name: S, fields: z.array(z.object({ name: S, type: S, nullable: z.boolean(), validation: S, default_value: S })), relationships: A, persistence: S })),
  flows: z.array(z.object({ id: S, task: S, entry_page_id: S, steps: z.array(z.object({ page_id: S, operation: S, state_change: S })), completion: S, back: S, cancel: S, failure_recovery: S })),
  navigation: z.array(z.object({ label: S, page_id: S, parameters: A })),
  pages: z.array(z.object({
    id: S, title: S, purpose: S, entries: A,
    components: z.array(z.object({ id: S, parent_id: S, type: S, text: S, binding: S, event_ids: A })),
    events: z.array(Event), validation: A,
    states: z.array(z.object({ id: S, kind: z.enum(['normal', 'empty', 'no_results', 'error', 'delete_confirmation', 'unsaved_changes']), condition: S, message: S, component_ids: A, event_ids: A })),
    keyboard_focus: S, back_behavior: S, long_text: S, font_scaling: S, accessibility: A,
  })),
  visual: z.object({ colors: z.array(z.object({ role: S, value: S })), typography: A, spacing: A, corners: A, icons: A }),
  compose: z.object({ components: A, ui_states: A, events: A, navigation_parameters: A, repository_responsibilities: A, type_examples: A }),
  decisions: A, unknowns: A, assumptions: A, validation_needed: A,
});
export const Review = z.object({ passed: z.boolean(), issues: z.array(z.object({ severity: z.enum(['blocking', 'minor']), location: S, issue: S, correction: S })), limitations: A });
export type DesignT = z.infer<typeof UnifiedDesign>;
