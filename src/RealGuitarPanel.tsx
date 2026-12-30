import type { Messages } from './i18n/messages';
import { noteName } from './music/noteNames';
import { positionsOf } from './music/notes';
import { Panel } from './Panel';
import { Switch } from './Switch';
import type { useRealGuitar } from './sound/useRealGuitar';

type Props = {
  text: Messages;
  /** The seven names to write the Detected Note with. */
  names: readonly string[];
  guitar: ReturnType<typeof useRealGuitar>;
};

/** Connects a Real Guitar, helps when it cannot be heard, and names what it plays. */
export function RealGuitarPanel({ text, names, guitar }: Props) {
  const { connection, trouble, note, meter, monitoring, monitor, connect, disconnect } = guitar;
  const connected = connection.status === 'connected';
  return (
    <div className="real-guitar" data-status={connection.status}>
      {note !== undefined && (
        <p className="detected-note">
          <strong>{noteName(note, names)}</strong>
          {positionsOf(note).length === 0 && <span>{text.realGuitar.outOfRange}</span>}
        </p>
      )}
      <Panel label={trouble ? text.realGuitar.troubled : connected ? text.realGuitar.on : text.realGuitar.name}>
        <p className="panel-heading">{text.realGuitar.name}</p>
        {connected ? (
          <>
            <label className="input-choice">
              {text.realGuitar.input}
              <select
                value={connection.input}
                onChange={(event) => void connect(event.target.value)}
              >
                {connection.inputs.map(({ id, name }, index) => (
                  <option key={id} value={id}>
                    {name || text.realGuitar.unnamedInput(index + 1)}
                  </option>
                ))}
              </select>
            </label>
            <div className="signal">
              <span>
                {text.realGuitar.signal}
                {/* The large name is behind this panel. */}
                {note !== undefined && <strong>{noteName(note, names)}</strong>}
              </span>
              <div className="signal-meter" ref={meter} />
            </div>
          </>
        ) : (
          <p className="panel-note">{text.realGuitar.meaning}</p>
        )}
        <p className="trouble" role="status">
          {trouble && text.realGuitar.troubles[trouble]}
        </p>
        {connected && !trouble && <p className="panel-note">{text.realGuitar.guide}</p>}
        {connected && (
          <div className="monitoring">
            <p>{text.realGuitar.monitoringWarning}</p>
            <Switch label={text.realGuitar.monitoring} on={monitoring} onChange={monitor} />
          </div>
        )}
        {connected ? (
          <button type="button" className="connect" onClick={disconnect}>
            {text.realGuitar.disconnect}
          </button>
        ) : (
          <button
            type="button"
            className="connect"
            disabled={connection.status === 'connecting'}
            onClick={() => void connect()}
          >
            {connection.status === 'connecting' ? text.realGuitar.connecting : text.realGuitar.connect}
          </button>
        )}
      </Panel>
    </div>
  );
}
