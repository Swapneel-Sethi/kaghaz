import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

import { ease } from '../lib/motion'

/**
  A quiet settle on first view. Content is never hidden: only a small vertical
  offset animates, so a capture or a frozen frame still shows every card.
*/
export function Reveal({ children, delay = 0, className, y = 10, as = 'div' }: { children: ReactNode; delay?: number; className?: string; y?: number; as?: 'div' | 'li' }) {
  const reduce = useReducedMotion()
  const Comp = as === 'li' ? motion.li : motion.div
  return (
    <Comp
      className={className}
      initial={reduce ? false : { y }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }}
      transition={{ duration: 0.5, delay, ease }}
    >
      {children}
    </Comp>
  )
}
