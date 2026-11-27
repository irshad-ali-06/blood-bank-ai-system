import { clsx } from 'clsx'
import { LayoutDashboard, Package, Brain, ArrowLeftRight, History } from 'lucide-react'

type Section = 'dashboard' | 'inventory' | 'predictions' | 'recommendations' | 'history'

interface SidebarProps {
  active: Section
  onChange: (s: Section) => void
}

const navItems: { id: Section; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Live Inventory', icon: Package },
  { id: 'predictions', label: 'AI Predictions', icon: Brain },
  { id: 'recommendations', label: 'Redistribution', icon: ArrowLeftRight },
  { id: 'history', label: 'Transfer History', icon: History },
]

export function Sidebar({ active, onChange }: SidebarProps) {
  return (
    <nav className="w-56 bg-white border-r border-slate-200 flex flex-col py-6 shrink-0">
      {navItems.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={clsx(
            'flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors text-left',
            active === id
              ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-600'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          )}
        >
          <Icon className={clsx('w-4 h-4', active === id ? 'text-blue-600' : 'text-slate-400')} />
          {label}
        </button>
      ))}
      <div className="mt-auto px-5 py-4 text-xs text-slate-400">
        Educational Simulation<br />Not for clinical use.
      </div>
    </nav>
  )
}

export type { Section }
