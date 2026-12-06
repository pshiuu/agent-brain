// Presentation only: the agent's Markdown remains the record. Ignore examples in
// fenced code and count only top-level checklist items as build steps.
export function sections (source = '') {
  const lines = source.replace(/<!--[\s\S]*?-->/g, '').replace(/\r\n?/g, '\n').split('\n')
  let fence = null
  const headings = []
  lines.forEach((line, index) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/)
    if (f) { if (!fence) fence = f[1]; else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null; return }
    if (fence) return
    const h = line.match(/^(#{2,6})\s+(.+?)\s*#*\s*$/)
    if (h) headings.push({ index, level: h[1].length, title: h[2] })
  })
  const level = Math.min(...headings.map(h => h.level))
  const top = headings.filter(h => h.level === level)
  const clean = text => text.replace(/^#\s+[^\n]*(?:\n|$)/, '').trim()
  const result = [{ title: '', key: '', body: clean(lines.slice(0, top[0]?.index).join('\n')) }]
  top.forEach((h, n) => result.push({ title: h.title, key: h.title.toLowerCase().replace(/[*_`]/g, '').replace(/:$/, '').trim(), body: lines.slice(h.index + 1, top[n + 1]?.index).join('\n').trim() }))
  return result.filter(s => s.body || s.title)
}

export function checklist (source = '') {
  const lines = source.split('\n'), matches = []
  let fence = null
  lines.forEach((line, index) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/)
    if (f) { if (!fence) fence = f[1]; else if (f[1][0] === fence[0] && f[1].length >= fence.length) fence = null; return }
    if (fence) return
    const m = line.match(/^(\s*)[-*+]\s+\[([ xX])\]\s+(.*)$/)
    if (m) matches.push({ index, indent: m[1].length, done: m[2].toLowerCase() === 'x', title: m[3] })
  })
  const indent = Math.min(...matches.map(m => m.indent))
  const top = matches.filter(m => m.indent === indent)
  return {
    intro: lines.slice(0, top[0]?.index).join('\n').trim(),
    steps: top.map((m, n) => ({ done: m.done, title: m.title, detail: lines.slice(m.index + 1, top[n + 1]?.index).join('\n').trim() }))
  }
}

export function ideaModel (idea) {
  const note = sections(idea.note), plan = sections(idea.plan), brief = sections(idea.brief)
  const find = (list, key) => list.find(s => s.key === key)?.body || ''
  const stepSection = plan.find(s => s.key === 'steps')
  const tasks = checklist(stepSection ? stepSection.body : idea.plan)
  const done = tasks.steps.filter(s => s.done).length
  return { note, plan, tasks, done, total: tasks.steps.length,
    next: tasks.steps.findIndex(s => !s.done),
    goal: find(plan, 'goal') || find(brief, 'goal') || find(note, 'goal') || find(brief, 'idea'),
    agreedGoal: !!find(plan, 'goal'),
    summary: find(note, 'where it stands') || find(note, ''),
    questions: find(note, 'open questions'), nextNote: find(note, 'next') }
}
