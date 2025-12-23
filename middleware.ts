// Middleware minimal pour Next.js
export function middleware(request) {
  // Log pour debug
  console.log('Middleware called for:', request.nextUrl.pathname)
  return null
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}