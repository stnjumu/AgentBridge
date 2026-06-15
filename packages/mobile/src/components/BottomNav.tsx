import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  pendingCount: number;
}

interface NavItem {
  id: TabId;
  label: string;
  icon: string;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡' },
  { id: 'approvals', label: 'Approvals', icon: '◈' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export function BottomNav({ activeTab, onTabChange, pendingCount }: BottomNavProps) {
  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <button
          key={item.id}
          className={`bottom-nav__item ${activeTab === item.id ? 'bottom-nav__item--active' : ''}`}
          onClick={() => onTabChange(item.id)}
          aria-label={item.label}
          role="tab"
          aria-selected={activeTab === item.id}
        >
          <span className="bottom-nav__icon">{item.icon}</span>
          <span className="bottom-nav__label">{item.label}</span>
          {item.id === 'approvals' && pendingCount > 0 && (
            <span className="bottom-nav__badge">{pendingCount > 99 ? '99+' : pendingCount}</span>
          )}
        </button>
      ))}
    </nav>
  );
}
