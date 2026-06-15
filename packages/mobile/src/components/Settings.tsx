import { useState } from 'react';
import { clearAuth, getServerUrl } from '../api/client';
import { setupPushNotifications } from '../api/push';

interface SettingsProps {
  connectionState: 'connected' | 'connecting' | 'disconnected' | 'error';
  latency: number | null;
  onUnpair: () => void;
}

export function Settings({ connectionState, latency, onUnpair }: SettingsProps) {
  const [pushEnabled, setPushEnabled] = useState(
    () => Notification.permission === 'granted',
  );
  const [pushLoading, setPushLoading] = useState(false);

  const serverUrl = getServerUrl() || '(using proxy)';

  const handleTogglePush = async () => {
    if (pushEnabled) {
      setPushEnabled(false);
      return;
    }

    setPushLoading(true);
    try {
      const success = await setupPushNotifications();
      setPushEnabled(success);
    } catch (err) {
      console.error('Push setup failed:', err);
    } finally {
      setPushLoading(false);
    }
  };

  const handleUnpair = () => {
    if (confirm('Unpair this device? You will need to pair again to receive notifications.')) {
      clearAuth();
      onUnpair();
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Settings</h1>
        <p className="page-header__subtitle">Configuration & preferences</p>
      </div>

      {/* Connection section */}
      <section className="settings-section">
        <h3 className="settings-section__title">Connection</h3>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">🌐</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Server</span>
              <span className="settings-item__value">{serverUrl}</span>
            </div>
          </div>
          <span className={`agent-card__status-badge status--${connectionState === 'connected' ? 'idle' : connectionState}`}>
            {connectionState}
          </span>
        </div>

        {latency !== null && (
          <div className="settings-item">
            <div className="settings-item__left">
              <div className="settings-item__icon">⚡</div>
              <div className="settings-item__text">
                <span className="settings-item__label">Latency</span>
                <span className="settings-item__value">{latency}ms round-trip</span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Notifications section */}
      <section className="settings-section">
        <h3 className="settings-section__title">Notifications</h3>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">🔔</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Push Notifications</span>
              <span className="settings-item__value">
                {pushEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
          <button
            className={`toggle ${pushEnabled ? 'toggle--active' : ''}`}
            onClick={handleTogglePush}
            disabled={pushLoading}
            aria-label="Toggle push notifications"
          >
            <span className="toggle__knob" />
          </button>
        </div>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">📳</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Vibration</span>
              <span className="settings-item__value">On for urgent events</span>
            </div>
          </div>
          <button className="toggle toggle--active" aria-label="Toggle vibration">
            <span className="toggle__knob" />
          </button>
        </div>
      </section>

      {/* Polling section */}
      <section className="settings-section">
        <h3 className="settings-section__title">Data</h3>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">🔄</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Polling Interval</span>
              <span className="settings-item__value">Every 3 seconds when app is open</span>
            </div>
          </div>
        </div>
      </section>

      {/* About & actions */}
      <section className="settings-section">
        <h3 className="settings-section__title">Device</h3>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">📱</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Platform</span>
              <span className="settings-item__value">
                {navigator.userAgent.includes('iPhone') ? 'iOS' :
                 navigator.userAgent.includes('Android') ? 'Android' : 'Desktop'}
              </span>
            </div>
          </div>
        </div>

        <div className="settings-item">
          <div className="settings-item__left">
            <div className="settings-item__icon">ℹ️</div>
            <div className="settings-item__text">
              <span className="settings-item__label">Version</span>
              <span className="settings-item__value">0.1.0-beta</span>
            </div>
          </div>
        </div>

        <button
          className="btn btn--deny"
          onClick={handleUnpair}
          style={{
            width: '100%',
            marginTop: 'var(--space-6)',
            padding: 'var(--space-4)',
          }}
        >
          ✕ Unpair Device
        </button>
      </section>
    </div>
  );
}
