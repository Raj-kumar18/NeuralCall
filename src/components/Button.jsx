import { useRef } from 'react';
import useMagnetic from '../lib/useMagnetic.js';
import { scrollToEl } from '../lib/motion.js';

const Arrow = () => (
  <svg className="arr" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M5 15 15 5M7 5h8v8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* variant: primary | ghost | dark.  href="#id" scrolls smoothly (Lenis), other hrefs are normal links. */
export default function Button({ variant = 'primary', small, href, onClick, children, arrow = true, magnetic = true, ...rest }) {
  const ref = useRef(null);
  useMagnetic(ref, magnetic ? 0.28 : 0);
  const cls = `btn btn-${variant}${small ? ' btn-sm' : ''}`;
  const external = href && /^https?:/.test(href);

  const handle = (e) => {
    if (href && href.startsWith('#')) {
      e.preventDefault();
      scrollToEl(document.getElementById(href.slice(1)));
    }
    if (onClick) onClick(e);
  };

  const inner = (
    <span>
      {children}
      {arrow && <Arrow />}
    </span>
  );

  if (href) {
    return (
      <a ref={ref} className={cls} href={href} onClick={handle} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {inner}
      </a>
    );
  }
  return (
    <button ref={ref} type="button" className={cls} onClick={handle} {...rest}>
      {inner}
    </button>
  );
}
