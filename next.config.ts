import type { NextConfig } from 'next'

/** The project's own Supabase URL (also covers custom domains and local `supabase start`). */
const supabaseUrl = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null
  } catch {
    return null
  }
})()

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      ...(supabaseUrl && !supabaseUrl.hostname.endsWith('.supabase.co')
        ? [
            {
              protocol: supabaseUrl.protocol.replace(':', '') as 'http' | 'https',
              hostname: supabaseUrl.hostname,
              port: supabaseUrl.port,
              pathname: '/storage/v1/object/public/**',
            },
          ]
        : []),
    ],
    // Only for a local Supabase stack during development (never in production).
    dangerouslyAllowLocalIP:
      process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(supabaseUrl?.hostname ?? ''),
  },
  experimental: {
    serverActions: {
      // Receipts are capped at 4 MB in the app; leave room for multipart overhead.
      bodySizeLimit: '5mb',
    },
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ]
  },
}

export default nextConfig
