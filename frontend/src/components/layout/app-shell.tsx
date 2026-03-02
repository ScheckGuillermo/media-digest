import { Outlet } from 'react-router';
import { NavBar } from '@/components/layout/nav-bar';

export function AppShell() {
  return (
    <div className="min-h-screen bg-surface-900">
      <NavBar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
