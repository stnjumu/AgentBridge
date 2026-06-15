import { useState, useCallback, useEffect } from 'react';
import type { TabId, AgentEvent, AgentStatus } from './types';
import { getServerUrl, getToken } from './api/client';
import { StatusBar } from './components/StatusBar';
import { BottomNav } from './components/BottomNav';
import { Dashboard } from './components/Dashboard';
import { Approvals } from './components/Approvals';
import { Settings } from './components/Settings';
import { PairDevice } from './components/PairDevice';
import { usePolling } from './hooks/usePolling';
import { useConnection } from './hooks/useConnection';
import { fetchPendingEvents, fetchAgentStatuses } from './api/client';

export default function App() {
  const [tab, setTab] = useState<TabId>('dashboard');
  const [isPaired, setIsPaired] = useState(() => !!getToken());
  const serverUrl = getServerUrl();
  const { state: connectionState, latency } = useConnection(serverUrl, 8000);

  // Polling for events and agent status (every 3s when paired)
  const eventsFetcher = useCallback(() => fetchPendingEvents(), []);
  const statusFetcher = useCallback(() => fetchAgentStatuses(), []);

  const {
    data: events,
    loading: eventsLoading,
    refetch: refetchEvents,
  } = usePolling<AgentEvent[]>(eventsFetcher, 3000, isPaired);

  const {
    data: agents,
    loading: agentsLoading,
  } = usePolling<AgentStatus[]>(statusFetcher, 5000, isPaired);

  // Listen for SW messages (e.g., FOCUS_EVENT from notification clicks)
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'FOCUS_EVENT') {
        setTab('approvals');
      }
    };
    navigator.serviceWorker?.addEventListener('message', handler);
    return () => navigator.serviceWorker?.removeEventListener('message', handler);
  }, []);

  const pendingCount = events?.length ?? 0;

  const handlePaired = () => {
    setIsPaired(true);
    setTab('dashboard');
  };

  // If not paired, show pairing screen
  if (!isPaired) {
    return (
      <div className="app-shell">
        <StatusBar connectionState="disconnected" latency={null} />
        <div className="app-content">
          <PairDevice onPaired={handlePaired} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <StatusBar connectionState={connectionState} latency={latency} />

      <div className="app-content">
        {tab === 'dashboard' && (
          <Dashboard
            events={events ?? []}
            agents={agents ?? []}
            eventsLoading={eventsLoading}
            agentsLoading={agentsLoading}
            onViewApprovals={() => setTab('approvals')}
          />
        )}
        {tab === 'approvals' && (
          <Approvals
            events={events ?? []}
            loading={eventsLoading}
            onResponded={refetchEvents}
          />
        )}
        {tab === 'settings' && (
          <Settings
            connectionState={connectionState}
            latency={latency}
            onUnpair={() => setIsPaired(false)}
          />
        )}
      </div>

      <BottomNav
        activeTab={tab}
        onTabChange={setTab}
        pendingCount={pendingCount}
      />
    </div>
  );
}
