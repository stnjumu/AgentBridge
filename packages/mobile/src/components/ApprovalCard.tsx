import { useState } from 'react';
import type { AgentEvent, ApprovalPayload, InputRequestPayload, NotificationPayload, EventType } from '../types';
import { respondToEvent } from '../api/client';

interface ApprovalCardProps {
  event: AgentEvent;
  index: number;
  onResponded: () => void;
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

function getTypeBadge(type: EventType): { label: string; className: string } {
  switch (type) {
    case 'approval_request':
      return { label: 'Approval', className: 'badge--approval' };
    case 'input_request':
      return { label: 'Input', className: 'badge--input' };
    case 'notification':
      return { label: 'Notice', className: 'badge--notification' };
    case 'status_update':
      return { label: 'Status', className: 'badge--status' };
    default:
      return { label: String(type), className: 'badge--approval' };
  }
}

function getAgentInitial(name: string): string {
  return name.charAt(0).toUpperCase();
}

export function ApprovalCard({ event, index, onResponded }: ApprovalCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [replyMode, setReplyMode] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [responding, setResponding] = useState(false);
  const [responded, setResponded] = useState(false);

  const payload = event.payload as ApprovalPayload & InputRequestPayload & NotificationPayload;
  const title = payload.title || payload.question || 'Event';
  const description = payload.description || payload.message || payload.context || '';
  const riskLevel = (payload as ApprovalPayload).riskLevel;
  const diff = (payload as ApprovalPayload).diff;
  const filePath = (payload as ApprovalPayload).filePath;
  const command = (payload as ApprovalPayload).command;
  const badge = getTypeBadge(event.type);
  const isUrgent = riskLevel === 'high' || riskLevel === 'critical';

  const handleRespond = async (decision: 'approved' | 'denied') => {
    setResponding(true);
    try {
      await respondToEvent(event.id, decision, replyText || undefined);
      setResponded(true);
      setTimeout(() => onResponded(), 600);
    } catch (err) {
      console.error('Failed to respond:', err);
    } finally {
      setResponding(false);
    }
  };

  const handleReply = async () => {
    if (!replyText.trim()) return;
    setResponding(true);
    try {
      await respondToEvent(event.id, 'approved', replyText);
      setResponded(true);
      setTimeout(() => onResponded(), 600);
    } catch (err) {
      console.error('Failed to reply:', err);
    } finally {
      setResponding(false);
    }
  };

  if (responded) {
    return null;
  }

  return (
    <div
      className={`approval-card ${isUrgent ? 'approval-card--urgent' : ''}`}
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Header */}
      <div className="approval-card__header">
        <div className="approval-card__source">
          <div className="approval-card__agent-icon">
            {getAgentInitial(event.source.name)}
          </div>
          <div className="approval-card__source-info">
            <span className="approval-card__agent-name">{event.source.name}</span>
            {event.source.project && (
              <span className="approval-card__project">{event.source.project}</span>
            )}
          </div>
        </div>
        <div className="approval-card__meta">
          <span className="approval-card__time">{getTimeAgo(event.timestamp)}</span>
          <span className={`approval-card__type-badge ${badge.className}`}>
            {badge.label}
          </span>
          {riskLevel && (
            <span className={`approval-card__risk risk--${riskLevel}`}>
              {riskLevel}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="approval-card__body">
        <h3 className="approval-card__title">{title}</h3>
        {description && (
          <p className="approval-card__description">{description}</p>
        )}
      </div>

      {/* Expandable context */}
      {(diff || command || filePath) && (
        <>
          <button
            className="approval-card__expand-toggle"
            onClick={() => setExpanded(!expanded)}
          >
            <span
              className={`approval-card__expand-icon ${expanded ? 'approval-card__expand-icon--open' : ''}`}
            >
              ▾
            </span>
            {expanded ? 'Hide details' : 'Show details'}
          </button>
          <div className={`approval-card__context ${expanded ? 'approval-card__context--open' : ''}`}>
            {filePath && (
              <span className="approval-card__filepath">{filePath}</span>
            )}
            {command && (
              <div className="approval-card__diff">
                <span style={{ color: 'var(--color-warning)', opacity: 0.7 }}>$ </span>
                {command}
              </div>
            )}
            {diff && (
              <pre className="approval-card__diff">
                {diff.split('\n').map((line, i) => {
                  if (line.startsWith('+')) {
                    return <span key={i} className="diff-line--add">{line}{'\n'}</span>;
                  }
                  if (line.startsWith('-')) {
                    return <span key={i} className="diff-line--remove">{line}{'\n'}</span>;
                  }
                  return <span key={i}>{line}{'\n'}</span>;
                })}
              </pre>
            )}
          </div>
        </>
      )}

      {/* Reply input */}
      {replyMode && (
        <div className="approval-card__reply">
          <textarea
            className="approval-card__reply-input"
            placeholder={event.type === 'input_request' ? 'Type your response…' : 'Add a comment…'}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            rows={2}
            autoFocus
          />
          <button
            className="btn btn--primary"
            style={{ flex: 'none', padding: '0 16px' }}
            onClick={handleReply}
            disabled={!replyText.trim() || responding}
          >
            ↑
          </button>
        </div>
      )}

      {/* Actions */}
      {event.requiresResponse && (
        <div className="approval-card__actions">
          {event.type === 'input_request' ? (
            <button
              className="btn btn--reply"
              onClick={() => setReplyMode(!replyMode)}
              disabled={responding}
            >
              ✎ Reply
            </button>
          ) : (
            <>
              <button
                className="btn btn--approve"
                onClick={() => handleRespond('approved')}
                disabled={responding}
              >
                ✓ Approve
              </button>
              <button
                className="btn btn--deny"
                onClick={() => handleRespond('denied')}
                disabled={responding}
              >
                ✕ Deny
              </button>
              <button
                className="btn btn--reply"
                onClick={() => setReplyMode(!replyMode)}
                disabled={responding}
                style={{ flex: '0.5' }}
              >
                ✎
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
