interface StatusBarProps {
  connectionState: 'connected' | 'connecting' | 'disconnected' | 'error';
  latency: number | null;
}

const connectionLabels: Record<string, string> = {
  connected: 'Connected',
  connecting: 'Connecting…',
  disconnected: 'Offline',
  error: 'Error',
};

export function StatusBar({ connectionState, latency }: StatusBarProps) {
  return (
    <header className="status-bar">
      <div className="status-bar__left">
        <svg className="status-bar__logo" viewBox="0 0 28 28" fill="none">
          <defs>
            <linearGradient id="sbg" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366f1" />
              <stop offset="1" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
          <rect width="28" height="28" rx="6" fill="url(#sbg)" />
          <path d="M 5 18 Q 14 7 23 18" stroke="white" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <line x1="9" y1="15" x2="9" y2="22" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <line x1="19" y1="15" x2="19" y2="22" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <line x1="4" y1="22" x2="24" y2="22" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="status-bar__title">AgentBridge</span>
      </div>

      <div className="status-bar__right">
        <div className="status-bar__connection">
          <span className={`status-dot status-dot--${connectionState}`} />
          <span>{connectionLabels[connectionState]}</span>
          {latency !== null && connectionState === 'connected' && (
            <span style={{ opacity: 0.6 }}>{latency}ms</span>
          )}
        </div>
      </div>
    </header>
  );
}
