import { describe, it, expect } from 'vitest'
import { limit, range, unique, type, safe } from '../../packages/engine/rules'
import { parse } from '../../packages/commands'
import { parseRules } from '../../packages/recipes/pack'
import { bundle, unpack } from '../../packages/workers/archive'
const task = { id: 9, files: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }
describe('decimal and binary limits', () => {
  for (const [n, u, max] of [
    [200, 'KB', 200000],
    [1.5, 'MB', 1500000],
    [1, 'KiB', 1024],
    [2, 'MiB', 2097152],
    ['0.000001', 'MB', 1],
    ['', 'KB', 0],
    [-2, 'KB', 0],
    [0, 'MB', 0],
    [2222, 'MB', 0],
    [1.00001, 'KB', 1000],
  ])
    it(n + ' ' + u, () => expect(limit(n, u)).toBe(max))
  it('uses actual integer bytes', () => {
    expect(limit(200, 'KB', true)).toBe(199999)
    expect(200001 <= limit(200)).toBe(false)
    expect(193000 <= limit(200)).toBe(true)
  })
})
it('parses user ranges safely', () => {
  expect(range('1-3,5,8-end', 9)).toEqual([1, 2, 3, 5, 8, 9])
  for (const r of ['0', '-1', '4-2', '1-10000000000000']) expect(() => range(r, 5)).toThrow()
})
it('rejects unsafe names and collisions', () => {
  for (const n of ['..', 'AUX.pdf', '/tmp/test', 'c:\\a']) expect(() => safe(n)).toThrow()
  expect(() => unique([{ name: 'A' }, { name: 'a' }])).toThrow()
})
it('maps English and Hinglish into the same actions', () => {
  expect(
    parse('Merge these and keep the result under one point five MB', task).settings,
  ).toMatchObject({ unit: 'MB', amount: '1.5', strict: true, tool: 'Merge PDF' })
  expect(parse('Siya, is PDF ko 200 KB se kam karo', { ...task, files: [] }).settings.strict).toBe(
    true,
  )
  expect(parse('extract pages two to five', task).settings.range).toBe('2-5')
  expect(parse('Hey Siya', task).view).toBe('notch')
  expect(parse('merge under two hundred k b', task).settings.amount).toBe('200')
})
it('asks for clarification and avoids consequential actions', () => {
  for (const phrase of [
    'make it 200',
    '200 KB',
    'save it',
    'extract pages 5 to 3',
    'delete this',
    'sign this',
  ])
    expect(parse(phrase, task).ask).toBeTruthy()
  expect(parse('move the last file to the front', task, 0.2).move).toBeUndefined()
})
it('extracts tentative pack rules', () => {
  expect(parseRules('Photo JPEG 200 x 230 px, 20–50 KB')[0]).toMatchObject({
    kb: 50,
    min: 20,
    w: 200,
    h: 230,
  })
})
it('round trips archive bytes with overhead', async () => {
  const blob = await bundle([new File(['abc'], 'text.txt')])
  expect(blob.size).toBeGreaterThan(3)
  expect(type(new Uint8Array(await blob.arrayBuffer()))).toBe('zip')
  expect(new TextDecoder().decode((await unpack(blob))['text.txt'])).toBe('abc')
})
