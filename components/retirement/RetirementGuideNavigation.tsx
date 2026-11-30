'use client';

import { useEffect, useState } from 'react';

export function RetirementGuideNavigation({ sections }: { sections: readonly (readonly [string, string])[] }) {
  const [current, setCurrent] = useState(sections[0]?.[0]);
  useEffect(() => {
    const headings = sections.map(([id]) => document.getElementById(id)).filter((element): element is HTMLElement => element !== null);
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
        const sectionOffset = headings[0] ? Number.parseFloat(getComputedStyle(headings[0]).scrollMarginTop) : 0;
        const top = Math.max(headerBottom, sectionOffset) + 8;
        const active = headings.findLast(heading => heading.getBoundingClientRect().top <= top) ?? headings[0];
        setCurrent(active?.id);
      });
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sections]);

  const list = <ol>{sections.map(([id, label]) => (
    <li key={id}><a href={`#${id}`} aria-current={current === id ? 'location' : undefined}>{label}</a></li>
  ))}</ol>;

  return <>
    <nav className="retirement-toc-desktop" aria-label="Table of contents"><h2>On this page</h2>{list}</nav>
    <details className="retirement-toc-mobile"><summary>On this page</summary>
      <nav aria-label="Table of contents">{list}</nav>
    </details>
  </>;
}

export function RetirementShare({ title }: { title: string }) {
  const [message, setMessage] = useState('');
  return <div className="retirement-share">
    <button type="button" onClick={async () => {
      const url = window.location.href.split('#')[0];
      try {
        if (navigator.share) {
          await navigator.share({ title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        setMessage('Link copied.');
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setMessage('Copy the address from your browser to share this guide.');
      }
    }}>Share guide</button>
    <span role="status">{message}</span>
  </div>;
}
