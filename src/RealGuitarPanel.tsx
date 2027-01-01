import type { Messages } from './i18n/messages';
import { noteName } from './music/noteNames';
import { positionsOf } from './music/notes';
import { isStandard, lowToHigh, standardTuning, tuningId, type Tuning } from './music/tuning';
import { Panel } from './Panel';
import { Switch } from './Switch';
import { TuningFinder } from './TuningFinder';
import type { useRealGuitar } from './sound/useRealGuitar';

type Props = {
  text: Messages;
  /** The seven names to write the Detected Note with. */
  names: readonly string[];
  guitar: ReturnType<typeof useRealGuitar>;
  tuning: Tuning;
  onChangeTuning: (tuning: Tuning) => void;
};

const panelId = 'real-guitar-panel';

type StatusProps = Pick<Props, 'text' | 'names' | 'guitar' | 'tuning'>;

/** What has to be seen without the Menu: the Detected Note, and that something is wrong. */
export function RealGuitarStatus({ text, names, guitar: { note, trouble }, tuning }: StatusProps) {
  return (
    <div className="real-guitar-status">
      {note !== undefined && (
        <p className="detected-note">
          <strong>{noteName(note, names)}</strong>
          {positionsOf(note, tuning).length === 0 && <span>{text.realGuitar.outOfRange}</span>}
        </p>
      )}
      {trouble && (
        <button type="button" className="panel-button" popoverTarget={panelId}>
          {text.realGuitar.troubled}
        </button>
      )}
    </div>
  );
}

/** Connects a Real Guitar, helps when it cannot be heard, and names what it plays. */
export function RealGuitarPanel({ text, names, guitar, tuning, onChangeTuning }: Props) {
  const { connection, trouble, note, meter, monitoring, monitor, connect, disconnect } = guitar;
  const connected = connection.status === 'connected';
  const id = tuningId(tuning);
  const tuningName = id ? text.tuning.names[id] : text.tuning.unnamed;
  const label = () => {
    if (trouble) return text.realGuitar.troubled;
    // Another Tuning changes the whole neck, so the Player can always see that one is in use.
    if (!isStandard(tuning)) return text.realGuitar.tuned(tuningName);
    return connected ? text.realGuitar.on : text.realGuitar.name;
  };
  return (
    <div className="real-guitar" data-status={connection.status}>
      <Panel name="real-guitar" label={label()} id={panelId}>
        {guitar.tuner ? (
          <TuningFinder
            text={text}
            names={names}
            tuner={guitar.tuner}
            onAskAgain={guitar.askAgain}
            onRestart={guitar.findTuning}
            onCancel={guitar.closeTuner}
            onUse={(found) => {
              guitar.closeTuner();
              onChangeTuning(found);
            }}
          />
        ) : (
          <>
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
              <div className="tuning">
                <p>
                  {text.tuning.current}: <strong>{tuningName}</strong>{' '}
                  <span>({lowToHigh.map((string) => noteName(tuning[string], names)).join(' ')})</span>
                </p>
                <div className="tuning-actions">
                  <button type="button" className="secondary" onClick={guitar.findTuning}>
                    {text.tuning.find}
                  </button>
                  {!isStandard(tuning) && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => onChangeTuning(standardTuning)}
                    >
                      {text.tuning.backToStandard}
                    </button>
                  )}
                </div>
              </div>
            )}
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
          </>
        )}
      </Panel>
    </div>
  );
}
