import type { AgentStatus } from '../types';

interface StatusPanelProps {
  agents: AgentStatus[];
  loading: boolean;
}

function getTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function getAvatarClass(type: string): string {
  const typeKey = type.toLowerCase();
  if (typeKey.includes('cursor')) return 'agent-card__avatar--cursor';
  if (typeKey.includes('copilot')) return 'agent-card__avatar--copilot';
  if (typeKey.includes('windsurf')) return 'agent-card__avatar--windsurf';
  return 'agent-card__avatar--custom';
}

function getStatusIcon(status: string): string {
  switch (status) {
    case 'working': return '⟳';
    case 'idle': return '●';
    case 'blocked': return '⏸';
    case 'error': return '✕';
    case 'disconnected': return '○';
    default: return '?';
  }
}

export function StatusPanel({ agents, loading }: StatusPanelProps) {
  if (loading && agents.length === 0) {
    return (
      <div className="agent-list stagger">
        {[1, 2].map((i) => (
          <div key={i} className="agent-card" style={{ opacity: 1 }}>
            <div className="agent-card__header">
              <div className="agent-card__info">
                <div className="skeleton" style={{ width: 38, height: 38, borderRadius: 12 }} />
                <div>
                  <div className="skeleton" style={{ width: 120, height: 14, marginBottom: 4 }} />
                  <div className="skeleton" style={{ width: 80, height: 10 }} />
                </div>
              </div>
            </div>
            <div className="skeleton" style={{ width: '100%', height: 12, marginBottom: 8 }} />
            <div className="skeleton" style={{ width: '60%', height: 12 }} />
          </div>
        ))}
      </div>
    );
  }

  if (agents.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state__icon">🤖</div>
        <h3 className="empty-state__title">No agents connected</h3>
        <p className="empty-state__message">
          Start an AI coding agent with the AgentBridge daemon running to see it here.
        </p>
      </div>
    );
  }

  return (
    <div className="agent-list stagger">
      {agents.map((agent, i) => (
        <div
          key={`${agent.source.name}-${agent.source.hostname || i}`}
          className="agent-card"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="agent-card__header">
            <div className="agent-card__info">
              <div className={`agent-card__avatar ${getAvatarClass(agent.source.type)}`}>
                {agent.source.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="agent-card__name">{agent.source.name}</div>
                {agent.source.project && (
                  <div className="agent-card__project">{agent.source.project}</div>
                )}
              </div>
            </div>
            <span className={`agent-card__status-badge status--${agent.status}`}>
              <span>{getStatusIcon(agent.status)}</span>
              {agent.status}
            </span>
          </div>

          <div className="agent-card__summary">{agent.summary}</div>

          {agent.progress !== undefined && agent.progress > 0 && (
            <div className="agent-card__progress">
              <div className="progress-bar">
                <div
                  className="progress-bar__fill"
                  style={{ width: `${Math.min(100, agent.progress)}%` }}
                />
              </div>
            </div>
          )}

          <div className="agent-card__footer">
            <span>{getTimeAgo(agent.lastActivity)}</span>
            {agent.pendingEvents > 0 && (
              <span className="agent-card__pending">
                <span className="agent-card__pending-count">{agent.pendingEvents}</span>
                pending
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
