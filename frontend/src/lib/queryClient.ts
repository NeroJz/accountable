import { QueryClient } from '@tanstack/react-query'

/** The app's one query client, shared so signing out can clear what it holds (U8). */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})
