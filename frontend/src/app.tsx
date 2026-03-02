import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppShell } from '@/components/layout/app-shell';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';

const UploadPage = lazy(() => import('@/pages/upload-page'));
const MediaListPage = lazy(() => import('@/pages/media-list-page'));
const TranscriptionPage = lazy(() => import('@/pages/transcription-page'));
const SummaryPage = lazy(() => import('@/pages/summary-page'));
const NotFoundPage = lazy(() => import('@/pages/not-found-page'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      {
        path: '/',
        element: (
          <Suspense fallback={<LoadingSkeleton />}>
            <UploadPage />
          </Suspense>
        ),
      },
      {
        path: '/media',
        element: (
          <Suspense fallback={<LoadingSkeleton />}>
            <MediaListPage />
          </Suspense>
        ),
      },
      {
        path: '/media/:id/transcription',
        element: (
          <Suspense fallback={<LoadingSkeleton />}>
            <TranscriptionPage />
          </Suspense>
        ),
      },
      {
        path: '/media/:id/summary',
        element: (
          <Suspense fallback={<LoadingSkeleton />}>
            <SummaryPage />
          </Suspense>
        ),
      },
      {
        path: '*',
        element: (
          <Suspense fallback={<LoadingSkeleton />}>
            <NotFoundPage />
          </Suspense>
        ),
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
