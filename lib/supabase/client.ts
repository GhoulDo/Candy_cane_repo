import { createBrowserClient as createClient } from "@supabase/ssr"

let client: ReturnType<typeof createClient> | null = null

export function createBrowserClient() {
  // Only create a new client if we don't have one or if we're in a server environment
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  }

  return client
}

// Legacy function name for backward compatibility
export function getSupabaseBrowserClient() {
  return createBrowserClient()
}
