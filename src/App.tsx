import { MotionConfig } from 'motion/react'
import { useEffect, useMemo } from 'react'

import { ToastProvider } from './components/Toast'
import { usePath } from './lib/router'
import { CaseView } from './app/CaseView'
import { Workspace } from './app/Workspace'
import { Landing } from './pages/Landing'
import { NotFound } from './pages/NotFound'

type Route = { name: 'landing' } | { name: 'app' } | { name: 'case'; id: string } | { name: '404' }

// Routes: / (landing), /app (workspace), /app/case/:id (case file), anything else 404.
export function App() {
  const path = usePath()
  const route = useMemo<Route>(() => {
    if (path === '/') return { name: 'landing' }
    if (path === '/app' || path === '/app/') return { name: 'app' }
    const match = /^\/app\/case\/([^/]+)$/.exec(path)
    if (match) return { name: 'case', id: decodeURIComponent(match[1]) }
    return { name: '404' }
  }, [path])

  useEffect(() => {
    if (route.name === 'landing') document.title = "Kaghaz — Open the letter. We'll handle the rest."
    else if (route.name === 'app') document.title = 'New notice · Kaghaz'
    else if (route.name === 'case') document.title = 'Case file · Kaghaz'
    else document.title = 'Page not found · Kaghaz'
  }, [route.name])

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        {route.name === 'landing' && <Landing />}
        {route.name === 'app' && <Workspace />}
        {route.name === 'case' && <CaseView key={route.id} id={route.id} />}
        {route.name === '404' && <NotFound />}
      </ToastProvider>
    </MotionConfig>
  )
}
