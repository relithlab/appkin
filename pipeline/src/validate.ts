import { paletteErrors } from './palette.js';
import { Comparison, Decisions, UnifiedDesign } from './schemas.js';


function unique(values: string[], label: string, errors: string[]) {
  if (new Set(values).size !== values.length) errors.push(`Duplicate ${label}`);
}
export function sourceErrors(refs: any[], specs: any[]) {
  return refs.flatMap(r => specs.some(s => s.app_id === r.app_id && s.features.some((f: any) => f.id === r.feature_id)) ? [] : [`Unknown source feature ${r.app_id}/${r.feature_id}`]);
}
export function validateComparison(c: any, specs: any[]) {
  const p = Comparison.safeParse(c); if (!p.success) return [p.error.message];
  const errors = sourceErrors([...c.tasks.flatMap((t: any) => t.sources), ...c.conflicts.flatMap((t: any) => t.sources)], specs);
  unique(c.tasks.map((t: any) => t.id), 'comparison task IDs', errors);
  unique(c.conflicts.map((t: any) => t.id), 'conflict IDs', errors);
  const optionIds = c.conflicts.flatMap((t: any) => t.options.map((o: any) => o.id)); unique(optionIds, 'option IDs', errors);
  for (const app of specs) if (!c.tasks.some((t: any) => t.sources.some((r: any) => r.app_id === app.app_id))) errors.push(`Comparison omits ${app.app_id}`);
  for (const t of c.conflicts) {
    if (t.options.length < 2 || t.options.length > 3) errors.push(`Conflict ${t.id} must have 2–3 options`);
    for (const o of t.options) for (const id of [...o.requires_option_ids, ...o.incompatible_option_ids]) if (!optionIds.includes(id)) errors.push(`Unknown option dependency ${id}`);
  }
  return errors;
}
export function validateDecisions(d: any, c: any, specs: any[]) {
  const p = Decisions.safeParse(d); if (!p.success) return [p.error.message];
  const errors = sourceErrors(d.selections.flatMap((s: any) => s.sources), specs);
  unique(d.selections.map((s: any) => s.conflict_id), 'selected conflict IDs', errors);
  const selected = new Set(d.selections.map((s: any) => s.option_id));
  for (const s of d.selections) {
    const conflict = c.conflicts.find((x: any) => x.id === s.conflict_id);
    const option = conflict?.options.find((x: any) => x.id === s.option_id);
    if (!option) { errors.push(`Invalid decision option ${s.conflict_id}/${s.option_id}`); continue; }
    for (const r of s.rejected) if (!conflict.options.some((o: any) => o.id === r.option_id) || r.option_id === s.option_id) errors.push(`Invalid rejected option ${r.option_id}`);
    for (const o of conflict.options) if (o.id !== s.option_id && !s.rejected.some((r: any) => r.option_id === o.id)) errors.push(`Missing rejection reason ${o.id}`);
    for (const dep of option.requires_option_ids) if (!selected.has(dep)) errors.push(`Unsatisfied dependency ${dep}`);
    for (const dep of option.incompatible_option_ids) if (selected.has(dep)) errors.push(`Incompatible selections ${s.option_id}/${dep}`);
  }
  for (const conflict of c.conflicts) if (conflict.blocking && !d.selections.some((s: any) => s.conflict_id === conflict.id)) errors.push(`Unresolved blocking conflict ${conflict.id}`);
  if (Object.entries(d.global_consistency).some(([k, v]) => k !== 'explanation' && v !== true)) errors.push('Decision set violates global constraints');
  return errors;
}
export function validateDesign(d: any, brief: any, decisions: any, specs: any[]) {
  const p = UnifiedDesign.safeParse(d); if (!p.success) return [p.error.message];
  const errors = [...sourceErrors(d.features.flatMap((f: any) => f.sources), specs), ...paletteErrors(d.visual.colors)];
  if (d.features.length > brief.max_features || !d.features.length) errors.push('Feature scope limit violated');
  if (d.navigation.length > brief.max_navigation) errors.push('Navigation scope limit violated');
  const pages = new Set(d.pages.map((p: any) => p.id)), flows = new Set(d.flows.map((f: any) => f.id));
  unique(d.pages.map((p: any) => p.id), 'page IDs', errors); unique(d.features.map((f: any) => f.id), 'design feature IDs', errors); unique(d.flows.map((f: any) => f.id), 'flow IDs', errors);
  const checkPage = (id: string) => { if (id && !pages.has(id)) errors.push(`Dangling navigation ${id}`); };
  for (const n of d.navigation) checkPage(n.page_id);
  for (const f of d.features) {
    f.page_ids.forEach(checkPage);
    for (const id of f.flow_ids) if (!flows.has(id)) errors.push(`Unknown flow ${id}`);
    if (!f.acceptance.length) errors.push(`Missing acceptance ${f.id}`);
    for (const a of f.acceptance) if (![a.given, a.when, a.then].every((v: string) => v.trim())) errors.push(`Empty acceptance case ${a.id}`);
    if (!f.page_ids.length && !f.flow_ids.length) errors.push(`Unmapped feature ${f.id}`);
    if (!f.sources.length && !f.proposed_reason) errors.push(`Missing provenance ${f.id}`);
  }
  for (const f of d.flows) { checkPage(f.entry_page_id); for (const s of f.steps) checkPage(s.page_id); if (!f.steps.length) errors.push(`Empty flow ${f.id}`); }
  for (const p of d.pages) {
    const components = new Set(p.components.map((c: any) => c.id)), events = new Set(p.events.map((e: any) => e.id));
    unique(p.components.map((c: any) => c.id), `component IDs on ${p.id}`, errors); unique(p.events.map((e: any) => e.id), `event IDs on ${p.id}`, errors);
    for (const c of p.components) {
      if (c.parent_id && !components.has(c.parent_id)) errors.push(`Unknown component parent ${c.id}`);
      for (const id of c.event_ids) if (!events.has(id)) errors.push(`Missing event ${p.id}/${id}`);
      if (/button|action/i.test(c.type) && !c.event_ids.length) errors.push(`Action without result ${p.id}/${c.id}`);
    }
    for (const e of p.events) { checkPage(e.target_page_id); if (!e.action || !e.state_change || !e.error_recovery) errors.push(`Incomplete action ${e.id}`); }
    for (const s of p.states) {
      for (const id of s.component_ids) if (!components.has(id)) errors.push(`Unknown state component ${id}`);
      for (const id of s.event_ids) if (!events.has(id)) errors.push(`Unknown state action ${id}`);
    }
    if (!p.states.some((s: any) => s.kind === 'normal')) errors.push(`Missing normal state ${p.id}`);
  }
  const coreTasks = Array.isArray(brief.core_tasks) ? brief.core_tasks : [];
  if (!coreTasks.length) errors.push('Brief must define core tasks');
  for (const task of coreTasks) if (!d.scope.core_tasks.includes(task)) errors.push(`Missing core task ${task}`);
  for (const kind of (brief.required_states || ['empty', 'error', ...(coreTasks.some((t: string) => /find|search/i.test(t)) ? ['no_results'] : []), ...(coreTasks.some((t: string) => /delete/i.test(t)) ? ['delete_confirmation'] : []), ...(coreTasks.some((t: string) => /create|edit|capture/i.test(t)) ? ['unsaved_changes'] : [])])) if (!d.pages.some((p: any) => p.states.some((s: any) => s.kind === kind))) errors.push(`Missing design state ${kind}`);
  for (const s of decisions.selections) if (!d.decisions.includes(s.option_id)) errors.push(`Design omits decision ${s.option_id}`);
  for (const id of d.decisions) if (!decisions.selections.some((s: any) => s.option_id === id)) errors.push(`Unknown design decision ${id}`);
  for (const e of d.entities) { unique(e.fields.map((f: any) => f.name), `entity fields ${e.id}`, errors); if (!e.persistence) errors.push(`Missing persistence ${e.id}`); }
  if (!d.compose.ui_states.length || !d.compose.repository_responsibilities.length) errors.push('Missing Compose contracts');
  return errors;
}
