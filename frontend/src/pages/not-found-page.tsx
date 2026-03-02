import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <div className="flex animate-fade-in flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="font-serif text-6xl text-surface-50">404</h1>
      <p className="mt-3 text-surface-300">Page not found</p>
      <Link
        to="/"
        className="mt-6 rounded-md bg-surface-700 px-4 py-2 text-sm font-medium text-surface-100 transition-colors hover:bg-surface-600"
      >
        Go home
      </Link>
    </div>
  );
}
