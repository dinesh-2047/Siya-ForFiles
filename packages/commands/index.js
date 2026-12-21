import { limit } from '../engine/rules'
const dictionary =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(
    ' ',
  )
export function normalize(raw) {
  return raw
    .toLowerCase()
    .replace(/\b(k|m)\s+b\b/g, '$1b')
    .replace(/\b(kilo|mega)bytes?\b/g, (_, w) => w[0] + 'b')
    .replace(/\b[a-z]+\b/g, (word) =>
      dictionary.includes(word) ? String(dictionary.indexOf(word)) : word,
    )
    .replace(/(\d+) hundred/g, (_, n) => String(100 * n))
    .replace(/(\d+) point (\d+)/g, '$1.$2')
    .trim()
}
/** Closed command set. No paths, saving, signing or deletion in this interface. */
export function parse(raw, task, confidence = 1) {
  const s = normalize(raw).replace(/^(?:hey )?(?:siya|sia|see (?:ya|yeah|ah))[, ]*/, '')
  const cmd = {
    task: task.id,
    refs: task.files.map((f) => f.id),
    confidence,
    risk: 'preview',
    confirm: confidence < 0.78,
  }
  if (cmd.confirm) return { ...cmd, ask: 'Check the words and press Enter to confirm.' }
  if (!s) return { ...cmd, view: 'notch' }
  if (/\b(save|sign|delete|clear|share|remove|overwrite|redact)\b/.test(s))
    return { ...cmd, ask: 'Use the on-screen controls to confirm this action.' }
  if (/^(open )?(studio|orbit|notch)$/.test(s)) return { ...cmd, view: s.split(' ').pop() }
  if (/^(un)?lock\b/.test(s)) return { ...cmd, pin: !s.startsWith('un') }
  if (s === 'cancel preview') return { ...cmd, cancel: true }
  if (/move.*last.*front/.test(s)) return { ...cmd, move: true }
  if (/extract|split/.test(s)) {
    const r = s.match(/(\d+)\s*(?:to|-)\s*(\d+)/)
    if (!r || +r[1] < 1 || +r[2] < +r[1]) return { ...cmd, ask: 'Enter a page range like 2-5.' }
    return { ...cmd, settings: { tool: 'Extract pages', range: r[1] + '-' + r[2] } }
  }
  const merge = /merge|combine|one (?:merged )?pdf/.test(s)
  const match = s.match(/(-?\d+(?:\.\d+)?)\s*(kb|mb|kib|mib|bytes)?/)
  if (!match && merge) return { ...cmd, settings: { tool: 'Merge PDF' } }
  if (!match) return { ...cmd, ask: 'Try “merge these under 500 KB” or “open Studio”.' }
  const [, amount, u] = match
  if (!u)
    return {
      ...cmd,
      ask: amount + ' KB or ' + amount + ' MB?',
      answers: ['KB', 'MB'].map((v) => s.replace(amount, amount + ' ' + v)),
    }
  const unit = { kb: 'KB', mb: 'MB', kib: 'KiB', mib: 'MiB', bytes: 'bytes' }[u]
  if (!limit(amount, unit)) return { ...cmd, ask: 'Choose a positive size up to 2 GB.' }
  if (!merge && task.files.length > 1 && !/each/.test(s))
    return { ...cmd, ask: 'Each file or one merged PDF?', answers: ['each ' + s, 'merge ' + s] }
  return {
    ...cmd,
    preview: true,
    settings: {
      tool: merge ? 'Merge PDF' : 'Compress',
      fit: true,
      amount,
      unit,
      strict: /under|below|se kam|less than/.test(s),
      scope: merge ? 'One merged PDF' : 'Each file',
    },
  }
}
