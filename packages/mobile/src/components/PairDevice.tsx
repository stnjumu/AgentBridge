import { useState } from 'react';
import { pairDevice, setServerUrl, setToken } from '../api/client';

interface PairDeviceProps {
  onPaired: () => void;
}

type PairStatus = 'idle' | 'connecting' | 'success' | 'error';

export function PairDevice({ onPaired }: PairDeviceProps) {
  const [serverUrl, setServerUrlInput] = useState('');
  const [pairingCode, setPairingCode] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [status, setStatus] = useState<PairStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!serverUrl.trim()) {
      setErrorMsg('Please enter the server URL');
      setStatus('error');
      return;
    }

    setStatus('connecting');
    setErrorMsg('');

    // Save the server URL before making the API call
    const normalizedUrl = serverUrl.trim().replace(/\/+$/, '');
    setServerUrl(normalizedUrl);

    try {
      const result = await pairDevice(
        pairingCode.trim(),
        deviceName.trim() || 'Mobile Device',
      );
      setToken(result.token);
      setStatus('success');
      setTimeout(onPaired, 1000);
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to pair device',
      );
    }
  };

  const handleQuickDemo = () => {
    // For demo/development — connect with default settings
    setServerUrl('');
    setToken('demo-token');
    setStatus('success');
    setTimeout(onPaired, 500);
  };

  return (
    <div className="pair-device fade-in">
      {/* Hero icon */}
      <div className="pair-device__icon">🔗</div>

      <h1 className="pair-device__title">Connect Your Device</h1>
      <p className="pair-device__subtitle">
        Pair this device with your AgentBridge server to receive notifications and approve agent actions.
      </p>

      <form className="pair-device__form" onSubmit={handlePair}>
        <div className="form-group">
          <label className="form-group__label">Server URL</label>
          <input
            className="form-group__input"
            type="url"
            placeholder="https://your-server.local:3100"
            value={serverUrl}
            onChange={(e) => setServerUrlInput(e.target.value)}
            autoComplete="url"
          />
        </div>

        <div className="form-group">
          <label className="form-group__label">Pairing Code</label>
          <input
            className="form-group__input"
            type="text"
            placeholder="Enter code from terminal"
            value={pairingCode}
            onChange={(e) => setPairingCode(e.target.value)}
            autoComplete="off"
            style={{
              fontFamily: "'SF Mono', 'Fira Code', monospace",
              letterSpacing: '0.15em',
              fontSize: 'var(--font-size-lg)',
              textAlign: 'center',
            }}
          />
        </div>

        <div className="form-group">
          <label className="form-group__label">Device Name (optional)</label>
          <input
            className="form-group__input"
            type="text"
            placeholder="My Phone"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            autoComplete="off"
          />
        </div>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={status === 'connecting'}
          style={{ width: '100%', padding: 'var(--space-4)' }}
        >
          {status === 'connecting' ? (
            <>
              <span className="loading-spinner__ring" style={{ width: 18, height: 18, borderWidth: 2 }} />
              Pairing…
            </>
          ) : (
            '🔗 Pair Device'
          )}
        </button>

        <button
          type="button"
          className="btn btn--ghost"
          onClick={handleQuickDemo}
          style={{ width: '100%', padding: 'var(--space-3)', fontSize: 'var(--font-size-sm)' }}
        >
          Skip → Demo Mode
        </button>
      </form>

      {status === 'success' && (
        <div className="pair-device__status pair-device__status--success">
          ✓ Successfully paired! Redirecting…
        </div>
      )}

      {status === 'error' && errorMsg && (
        <div className="pair-device__status pair-device__status--error">
          ✕ {errorMsg}
        </div>
      )}
    </div>
  );
}
