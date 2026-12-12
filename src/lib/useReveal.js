import { useEffect } from 'react';
import { revealOnScroll, reduceMotion } from './motion.js';

export default function useReveal(ref) {
  useEffect(() => {
    if (reduceMotion() || !ref.current) return undefined;
    return revealOnScroll(ref.current);
  }, [ref]);
}
