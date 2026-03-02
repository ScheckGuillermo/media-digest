import { NavLink } from 'react-router';

function navLinkClass({ isActive }: { isActive: boolean }) {
  return `text-sm font-medium transition-colors ${
    isActive
      ? 'text-accent-400'
      : 'text-surface-300 hover:text-surface-100'
  }`;
}

export function NavBar() {
  return (
    <nav className="border-b border-surface-700 bg-surface-800/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <NavLink to="/" className="font-serif text-xl text-surface-50">
          MediaDigest
        </NavLink>
        <div className="flex items-center gap-6">
          <NavLink to="/" className={navLinkClass} end>
            Upload
          </NavLink>
          <NavLink to="/media" className={navLinkClass}>
            Library
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
