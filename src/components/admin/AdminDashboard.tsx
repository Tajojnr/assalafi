import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ClipboardList,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  RefreshCw,
  Settings,
  ShoppingBag,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { getAdminName, getAdminSession, onAdminSessionChange, signOutAdmin } from '../../lib/admin-auth';
import { SHOP } from '../../lib/policy';
import { computeCustomers } from './admin-analytics';
import { AdminLogin } from './AdminLogin';
import { CustomersTab } from './CustomersTab';
import { CustomOrdersTab } from './CustomOrdersTab';
import { DataSyncTab } from './DataSyncTab';
import { ExpensesTab } from './ExpensesTab';
import { InventoryTab } from './InventoryTab';
import { OrdersTab } from './OrdersTab';
import { NamePrompt } from './NamePrompt';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { useAdminData } from './useAdminData';

type AdminTabId = 'overview' | 'orders' | 'custom' | 'inventory' | 'customers' | 'expenses' | 'sync' | 'settings';

interface TabDefinition {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  count?: number;
}

/** undefined while the saved session is still being checked. */
type SessionState = Session | null | undefined;

/** Tabs shown directly in the phone bottom bar. The rest live in the menu sheet. */
const BOTTOM_BAR_IDS: readonly AdminTabId[] = ['overview', 'orders', 'inventory', 'custom'];

/** Tabs already restyled for the dark shell. The rest still sit on a temporary light panel. */
const DARK_TAB_IDS: readonly AdminTabId[] = ['overview', 'orders', 'custom', 'settings'];

const LOGO_PRIMARY = '/assets/assalafy-logo.webp';
const LOGO_FALLBACK = '/assets/assalafy-mark.webp';

/** Swaps to the fallback logo once, so a missing fallback cannot loop. */
function swapToFallbackLogo(event: { currentTarget: HTMLImageElement }): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackUsed) return;
  image.dataset.fallbackUsed = 'true';
  image.src = LOGO_FALLBACK;
}

function AdminLogo({ className }: { className: string }) {
  return (
    <img
      src={LOGO_PRIMARY}
      alt=""
      aria-hidden
      onError={swapToFallbackLogo}
      className={`flex-shrink-0 object-contain ${className}`}
    />
  );
}

interface SidebarButtonProps {
  tab: TabDefinition;
  isActive: boolean;
  onSelect: (id: AdminTabId) => void;
}

function SidebarButton({ tab, isActive, onSelect }: SidebarButtonProps) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={() => onSelect(tab.id)}
      className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
        isActive
          ? 'border-amber-glow/40 bg-amber-dim text-amber-glow'
          : 'border-transparent text-titanium-300 hover:bg-gunmetal-800 hover:text-titanium-100'
      }`}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      <span className="flex-1">{tab.label}</span>
      {tab.count !== undefined && <span className="text-xs text-titanium-400">{tab.count}</span>}
    </button>
  );
}

interface BottomBarButtonProps {
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  onClick: () => void;
}

function BottomBarButton({ label, icon: Icon, isActive, onClick }: BottomBarButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={onClick}
      className={`flex flex-1 flex-col items-center gap-1 pb-1.5 pt-2.5 text-[11px] font-semibold transition-colors ${
        isActive ? 'text-amber-glow' : 'text-titanium-400'
      }`}
    >
      <span
        className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
          isActive ? 'bg-amber-dim' : ''
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span>{label}</span>
    </button>
  );
}

function AdminWorkspace({ session }: { session: Session }) {
  const email = session.user.email ?? 'admin';
  const adminName = getAdminName(session);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(adminName === null);
  const data = useAdminData();
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const customers = useMemo(() => computeCustomers(data.orders), [data.orders]);

  const tabs: readonly TabDefinition[] = [
    { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', shortLabel: 'Orders', icon: ShoppingBag, count: data.orders.length },
    {
      id: 'custom',
      label: 'Custom requests',
      shortLabel: 'Custom',
      icon: ClipboardList,
      count: data.customOrders.length,
    },
    { id: 'inventory', label: 'Inventory', shortLabel: 'Stock', icon: Package, count: data.products.length },
    { id: 'customers', label: 'Customers', shortLabel: 'Customers', icon: Users, count: customers.length },
    { id: 'expenses', label: 'Expenses', shortLabel: 'Expenses', icon: Receipt, count: data.expenses.length },
        { id: 'sync', label: 'Data and sync', shortLabel: 'Data', icon: Database },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  const bottomTabs = BOTTOM_BAR_IDS.flatMap((id) => tabs.filter((tab) => tab.id === id));
  const menuTabs = tabs.filter((tab) => !BOTTOM_BAR_IDS.includes(tab.id));
  const activeDefinition = tabs.find((tab) => tab.id === activeTab);
  const isMenuTabActive = menuTabs.some((tab) => tab.id === activeTab);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const selectTab = (id: AdminTabId) => {
    setActiveTab(id);
    setIsMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const renderTab = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab
            orders={data.orders}
            customOrders={data.customOrders}
            expenses={data.expenses}
            products={data.products}
            isLoading={data.isLoading}
            onNavigate={selectTab}
            adminName={adminName}
          />
        );
      case 'orders':
        return <OrdersTab orders={data.orders} source={data.sources.orders} onChanged={data.refresh} />;
      case 'custom':
        return (
          <CustomOrdersTab
            customOrders={data.customOrders}
            source={data.sources.customOrders}
            onChanged={data.refresh}
          />
        );
      case 'inventory':
        return <InventoryTab products={data.products} />;
      case 'customers':
        return <CustomersTab customers={customers} />;
      case 'expenses':
        return <ExpensesTab expenses={data.expenses} source={data.sources.expenses} onChanged={data.refresh} />;
      case 'sync':
        return <DataSyncTab products={data.products} sources={data.sources} />;
      case 'settings':
        return <SettingsTab session={session} />;
    }
  };

  return (
    <div className="min-h-screen bg-gunmetal-950 text-titanium-200">
          {isWelcomeOpen && <NamePrompt onClose={() => setIsWelcomeOpen(false)} />}

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gunmetal-800 bg-gunmetal-900 lg:flex">
        <div className="flex items-center gap-3 border-b border-gunmetal-800 px-5 py-5">
          <AdminLogo className="h-10 w-10" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold text-titanium-100">{SHOP.name}</p>
            <p className="text-[11px] text-titanium-400">Admin</p>
          </div>
        </div>

        <nav role="tablist" aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {tabs.map((tab) => (
            <SidebarButton key={tab.id} tab={tab} isActive={activeTab === tab.id} onSelect={selectTab} />
          ))}
        </nav>

        <div className="border-t border-gunmetal-800 px-5 py-4">
          <p className="text-[11px] text-titanium-500">Signed in as</p>
          <p className="truncate text-xs text-titanium-300">{email}</p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-gunmetal-800 bg-gunmetal-900/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
              <AdminLogo className="h-9 w-9" />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-sm font-bold text-titanium-100">{SHOP.name}</p>
                <p className="text-[11px] text-titanium-400">Admin</p>
              </div>
            </div>
            <h1 className="hidden text-base font-bold text-titanium-100 lg:block">
              {activeDefinition?.label}
            </h1>

            <div className="flex flex-shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={data.isLoading}
                onClick={() => void data.refresh()}
                aria-label="Refresh data"
                className="flex h-9 items-center gap-2 rounded-full border border-gunmetal-700 bg-gunmetal-800 px-3 text-xs font-semibold text-titanium-100 transition-colors hover:border-amber-glow disabled:opacity-40"
              >
                <RefreshCw className={`h-4 w-4 ${data.isLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{data.isLoading ? 'Refreshing...' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                aria-label="Sign out"
                className="flex h-9 items-center gap-2 rounded-full border border-gunmetal-700 bg-gunmetal-800 px-3 text-xs font-semibold text-titanium-100 transition-colors hover:border-amber-glow"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="px-3 pb-28 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
          <div
            role="tabpanel"
            className={`mx-auto max-w-7xl ${
              DARK_TAB_IDS.includes(activeTab)
                ? 'text-titanium-100'
                : 'rounded-2xl bg-neutral-50 p-3 text-neutral-900 sm:p-6'
            }`}
          >
            <p className="mb-4 text-lg font-semibold lg:hidden">{activeDefinition?.label}</p>
            {renderTab()}
          </div>
        </main>
      </div>

      {/* Phone bottom bar */}
      <nav
        role="tablist"
        aria-label="Admin sections"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-gunmetal-700 bg-gunmetal-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        {bottomTabs.map((tab) => (
          <BottomBarButton
            key={tab.id}
            label={tab.shortLabel}
            icon={tab.icon}
            isActive={activeTab === tab.id}
            onClick={() => selectTab(tab.id)}
          />
        ))}
        <BottomBarButton
          label="Menu"
          icon={Menu}
          isActive={isMenuTabActive || isMenuOpen}
          onClick={() => setIsMenuOpen((current) => !current)}
        />
      </nav>

      {/* Phone menu sheet */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close the menu"
            onClick={() => setIsMenuOpen(false)}
            className="absolute inset-0 bg-black/70"
          />
          <div
            role="dialog"
            aria-label="More sections"
            className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-amber-glow/40 bg-gunmetal-900 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold text-titanium-100">More</p>
              <button
                type="button"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close the menu"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gunmetal-800 text-titanium-400 hover:text-titanium-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2">
              {menuTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-amber-glow/40 bg-amber-dim text-amber-glow'
                        : 'border-gunmetal-700 bg-gunmetal-800 text-titanium-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span className="flex-1">{tab.label}</span>
                    {tab.count !== undefined && (
                      <span className="text-xs text-titanium-400">{tab.count}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 truncate px-1 text-[11px] text-titanium-500">Signed in as {email}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminDashboard() {
  const [session, setSession] = useState<SessionState>(undefined);

  useEffect(() => {
    let isCurrent = true;

    void getAdminSession().then((existing) => {
      if (isCurrent) setSession(existing);
    });
    const unsubscribe = onAdminSessionChange((next) => {
      if (isCurrent) setSession(next);
    });

    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gunmetal-950 text-sm text-titanium-400">
        Checking your session...
      </div>
    );
  }

  if (session === null) {
    return <AdminLogin />;
  }

 return <AdminWorkspace session={session} />;
}