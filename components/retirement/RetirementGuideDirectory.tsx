'use client';

import { useState } from 'react';
import Link from 'next/link';

export type RetirementDirectoryEntry = { state: string; title: string; description: string; href: string };

export function RetirementGuideDirectory({ guides }: { guides: RetirementDirectoryEntry[] }) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const matches = guides.filter(guide => guide.state.toLowerCase().includes(search));
  return <div className="retirement-directory">
    <label>Search by state<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Enter a state" /></label>
    <p className="retirement-caption" role="status">{matches.length ? `${matches.length} ${matches.length === 1 ? 'guide' : 'guides'}` : 'No published guides match this state.'}</p>
    <ul>{matches.map(guide => <li key={guide.href}>
      <Link href={guide.href}><strong>{guide.title}</strong><span>{guide.description}</span></Link>
    </li>)}</ul>
  </div>;
}
