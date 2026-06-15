import type { AgentEvent } from '../types';
import { ApprovalCard } from './ApprovalCard';

interface ApprovalsProps {
  events: AgentEvent[];
  loading: boolean;
  onResponded: () => void;
}

export function Approvals({ events, loading, onResponded }: ApprovalsProps) {
  return (
    <div className="fade-in">
      <div className="page-header">
        <h1 className="page-header__title">Approvals</h1>
        <p className="page-header__subtitle">
          {events.length > 0
            ? `${events.length} event${events.length !== 1 ? 's' : ''} waiting for your response`
            : 'All caught up'}
        </p>
      </div>

      {loading && events.length === 0 && (
        <div className="loading-spinner">
          <div className="loading-spinner__ring" />
          <span className="loading-spinner__text">Loading events…</span>
        </div>
      )}

      {!loading && events.length === 0 && (
        <div className="empty-state">
          <div className="empty-state__icon">✓</div>
          <h3 className="empty-state__title">All clear!</h3>
          <p className="empty-state__message">
            No pending approvals. Your agents are running smoothly.
          </p>
        </div>
      )}

      <div className="stagger">
        {events.map((event, i) => (
          <ApprovalCard
            key={event.id}
            event={event}
            index={i}
            onResponded={onResponded}
          />
        ))}
      </div>
    </div>
  );
}
