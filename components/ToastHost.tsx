'use client';

import { useEffect, useRef, useState } from 'react';

export default function ToastHost() {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onToast = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      setShow(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setShow(false), 2200);
    };
    window.addEventListener('ah:toast', onToast);
    return () => {
      window.removeEventListener('ah:toast', onToast);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div id="toast" className={`toast${show ? ' show' : ''}`} role="status" aria-live="polite">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5ee08b" strokeWidth="2.5" strokeLinecap="round">
        <path d="M20 6L9 17l-5-5" />
      </svg>
      {msg}
    </div>
  );
}
