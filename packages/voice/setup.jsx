import { useState, useEffect } from 'react'
import { available, install, removeModel, listen, stop } from './index'
import { useApp, preferences, update } from '../session'
export function VoiceSetup() {
  const { prefs: p, voice, level } = useApp()
  const [ready, R] = useState(false),
    [status, S] = useState(''),
    [mics, M] = useState([])
  useEffect(() => {
    available()
      .then((r) => {
        R(r)
        update({ modelReady: r })
      })
      .catch(() => S('Storage unavailable.'))
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((list) => M(list.filter((m) => m.kind === 'audioinput')))
      .catch(() => {})
  }, [voice])
  async function setup(input) {
    S('Checking pack…')
    try {
      await install(input)
      update({ modelReady: true })
      R(true)
      S('')
    } catch (e) {
      S(e.message)
    }
  }
  return (
    <>
      <h3>
        Hey Siya <small>· Hey See-yaa · हे सिया</small>
      </h3>
      <p>
        Optional English speech runs locally. Hands-free mode keeps the microphone on until you mute
        it or leave this page. Say the name, then give one command within six seconds.
      </p>
      <p role="status">
        {voice} · {ready ? 'English installed' : 'English model required'}
      </p>
      {ready ? (
        <button
          onClick={async () => {
            await removeModel()
            update({ modelReady: false })
            R(false)
          }}
        >
          Remove English model
        </button>
      ) : (
        <>
          <button className="outline" onClick={() => setup()}>
            Install offline English · 40 MB
          </button>
          <label className="field">
            Import english.tar.gz
            <input
              type="file"
              onChange={(e) => {
                if (e.target.files[0]) setup(e.target.files[0])
              }}
            />
          </label>
        </>
      )}
      {status && <p>{status}</p>}
      <label className="field">
        Microphone
        <select value={p.device || ''} onChange={(e) => preferences({ device: e.target.value })}>
          <option value="">Default input</option>
          {mics
            .filter((m) => m.deviceId)
            .map((m, i) => (
              <option key={i} value={m.deviceId}>
                {m.label || 'Microphone ' + (i + 1)}
              </option>
            ))}
        </select>
      </label>
      <label>
        Input gain
        <input
          type="range"
          value={p.sensitivity || 1}
          min=".5"
          max="2"
          step=".1"
          onChange={(e) => preferences({ sensitivity: +e.target.value })}
        />
      </label>
      {voice === 'Testing microphone' && <meter value={level || 0} max="1" />}
      {['Off', 'Unavailable'].includes(voice) ? (
        <>
          <button onClick={() => listen('test')}>Test microphone · 6s</button>
          <button className="primary" disabled={!ready} onClick={() => listen('wake')}>
            Enable Hey Siya
          </button>
          <button className="outline" disabled={!ready} onClick={() => listen('push')}>
            Push to talk · 6s
          </button>
        </>
      ) : (
        <button className="primary" onClick={stop}>
          Stop microphone
        </button>
      )}
      {ready && (
        <small>For press-and-hold, use the microphone in the open notch. Release to finish.</small>
      )}
      <small>
        Use “open Studio” or “merge these under five hundred KB”. Speech can make mistakes. Review
        the recognized command before saving.
      </small>
    </>
  )
}
