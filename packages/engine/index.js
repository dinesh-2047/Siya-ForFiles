import { range, kind, total, unique, safe } from './rules'
import { fit } from './fit'
import { combine, split, strip } from './document'
import { render, inspect, encode, canvas } from './render'
import { bundle } from '../workers/archive'
export async function processFiles(items, s, tick, signal) {
  const files = items.map((i) => i.file),
    first = files[0]
  let outputs = [],
    warnings = [],
    originals = [],
    extra = {}
  const single = ['Split', 'Extract pages', 'OCR', 'Privacy', 'Blank pages']
  if (single.includes(s.tool) && files.length !== 1)
    throw Error('Use one document for this tool. Park this tray to start a new one.')
  if (s.tool === 'Application Pack')
    return (await import('../recipes/pack')).prepare(items, s, tick, signal)
  if (s.tool === 'Merge PDF' && items.length < 2) throw Error('Add another document to merge.')
  if (s.tool === 'Compress' && s.scope !== 'One merged PDF') outputs = files
  else if (s.tool === 'Rename') {
    for (const [i, file] of files.entries()) {
      const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : ''
      const name =
        s.pattern
          .replaceAll('{n}', String(i + 1).padStart(2, '0'))
          .replaceAll('{name}', () => file.name.slice(0, file.name.length - ext.length))
          .replaceAll('{date}', new Date().toISOString().slice(0, 10))
          .replaceAll(
            '{pages}',
            s.pattern.includes('{pages}') ? String((await inspect(file)).pages || 0) : '',
          ) + ext
      outputs.push(new File([file], safe(name), { type: file.type }))
    }
  } else if (s.tool === 'Split' || s.tool === 'Extract pages') outputs = await split(first, s, tick)
  else if (s.tool === 'Privacy') outputs = [await strip(first)]
  else if (['OCR', 'Blank pages', 'Compare'].includes(s.tool))
    return (await import('./text')).analyze(files, s, tick, signal)
  else if (s.tool === 'Convert' && s.format !== 'PDF') {
    for (const [i, file] of files.entries()) {
      const info = await inspect(file),
        ids = range(s.range, info.pages || 1)
      const long = s.format === 'Long PNG'
      const pages = []
      for (const n of ids) {
        await tick('Converting page ' + n)
        const c = await render(file, n, 1600)
        if (long) {
          pages.push(c)
          if (pages.reduce((sum, c) => sum + c.height, 0) > 15000)
            throw Error('Choose fewer pages for a long image.')
        } else
          outputs.push(
            new File(
              [await encode(c, s.format.toLowerCase())],
              'Siya-' + (i + 1) + '-' + n + '.' + s.format.toLowerCase(),
              { type: 'image/' + s.format.toLowerCase() },
            ),
          )
      }
      if (long) {
        const c = canvas(
          Math.max(...pages.map((p) => p.width)),
          pages.reduce((sum, p) => sum + p.height, 0),
        )
        let y = 0
        for (const page of pages) {
          c.getContext('2d').drawImage(page, 0, y)
          y += page.height
        }
        outputs.push(
          new File([await encode(c)], 'Siya-long-' + (i + 1) + '.png', { type: 'image/png' }),
        )
      }
    }
  } else outputs = [await combine(items, s, tick)]
  originals = outputs.slice()
  if (s.fit) {
    const opts = s.scope === 'Entire ZIP' ? { ...s, max: Math.floor(s.max / outputs.length) } : s
    for (const [i, file] of originals.entries()) outputs[i] = await fit(file, opts, tick, signal)
    if (s.scope === 'Entire ZIP') outputs = [await bundle(outputs, signal)]
  }
  await tick('Checking output')
  unique(outputs)
  const details = []
  for (const file of outputs) {
    const info = await inspect(file)
    if (!file.size) throw Error('Empty output.')
    if (info.forms) warnings.push('Check interactive fields before submitting.')
    details.push(info)
  }
  if (outputs.some((f) => f.size > s.max))
    warnings.push(
      'Target not reached. This is the best measured candidate. Raise the limit, split, or try another profile.',
    )
  if (s.fit && s.minimum && outputs.some((f) => f.size < +s.minimum))
    warnings.push('Below the requested minimum. No padding added.')
  if (total(outputs) > total(files) && s.fit) warnings.push('The result is larger than the input.')
  if (s.flatten) warnings.push('Scan-style export may remove text and accessibility information.')
  if (
    files.length === 1 &&
    outputs.length === 1 &&
    (await kind(first)) === (await kind(outputs[0]))
  )
    originals = [first]
  return { outputs, originals, warnings, details, ...extra }
}
