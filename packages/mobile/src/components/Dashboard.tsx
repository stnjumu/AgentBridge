import type { AgentEvent, AgentStatus } from '../types';
import { StatusPanel } from './StatusPanel';
import { ApprovalCard } from './ApprovalCard';

interface DashboardProps {
  events: AgentEvent[];
  agents: AgentStatus[];
  eventsLoading: boolean;
  agentsLoading: boolean;
  onViewApprovals: () => void;
}

export function Dashboard({
  events,
  agents,
  eventsLoading,
  agentsLoading,
  onViewApprovals,
}: DashboardProps) {
  const workingAgents = agents.filter((a) => a.status === 'working').length;
  const blockedAgents = agents.filter((a) => a.status === 'blocked' || a.status === 'error').length;
  const recentEvents = events.slice(0, 2);

  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Dashboard</h1>
        <p className="page-header__subtitle">Your AI agents at a glance</p>
      </div>

      {/* Stats */}
      <div className="stats-grid stagger">
        <div className="stat-card" style={{ animationDelay: '0ms' }}>
          <div className="stat-card__value stat-card__value--accent">{agents.length}</div>
          <div className="stat-card__label">Agents</div>
        </div>
        <div className="stat-card" style={{ animationDelay: '60ms' }}>
          <div className="stat-card__value stat-card__value--warning">{events.length}</div>
          <div className="stat-card__label">Pending</div>
        </div>
        <div className="stat-card" style={{ animationDelay: '120ms' }}>
          <div className="stat-card__value stat-card__value--success">{workingAgents}</div>
          <div className="stat-card__label">Working</div>
        </div>
        <div className="stat-card" style={{ animationDelay: '180ms' }}>
          <div className="stat-card__value stat-card__value--danger">{blockedAgents}</div>
          <div className="stat-card__label">Blocked</div>
        </div>
      </div>

      {/* Recent approvals */}
      {recentEvents.length > 0 && (
        <section style={{ marginBottom: 'var(--space-6)' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)',
          }}>
            <h2 style={{
              fontSize: 'var(--font-size-md)',
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
            }}>
              Recent Approvals
            </h2>
            {events.length > 2 && (
              <button
                className="btn btn--ghost"
                style={{ flex: 'none', padding: '4px 12px', fontSize: 'var(--font-size-xs)' }}
                onClick={onViewApprovals}
              >
                View all ({events.length})
              </button>
            )}
          </div>
          {recentEvents.map((event, i) => (
            <ApprovalCard
              key={event.id}
              event={event}
              index={i}
              onResponded={onViewApprovals}
            />
          ))}
        </section>
      )}

      {/* Agent statuses */}
      <section>
        <h2 style={{
          fontSize: 'var(--font-size-md)',
          fontWeight: 600,
          color: 'var(--color-text-secondary)',
          marginBottom: 'var(--space-4)',
        }}>
          Connected Agents
        </h2>
        <StatusPanel agents={agents} loading={agentsLoading} />
      </section>
    </div>
  );
}
