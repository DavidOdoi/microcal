import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RetirementGuideDirectory } from '@/components/retirement/RetirementGuideDirectory';
import { PageHero } from '@/components/site/PageHero';
import { publishedRelocationGuides, relocationDirectoryPath, relocationGuidePath, visibleRelocationGuides } from '@/lib/relocation-guides';

export function generateMetadata(): Metadata {
  return {
    title: 'Relocation and Cost of Living',
    description: 'Compare places to live, housing costs and household budgets with our state relocation guides.',
    ...(publishedRelocationGuides.length
      ? { alternates: { canonical: relocationDirectoryPath } }
      : { robots: { index: false, follow: false } }),
  };
}

export default function RelocationDirectory() {
  if (!visibleRelocationGuides.length) notFound();

  return <>
    <PageHero editorial={{}} eyebrow="State guides" title="Relocation and Cost of Living" crumbs={
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Relocation and Cost of Living</span></nav>
    }>Compare places to live, housing costs and household budgets.</PageHero>
    <section className="container-site">
      <h2 className="section-title">State relocation guides</h2>
      <RetirementGuideDirectory guides={visibleRelocationGuides.map(guide => ({
        state: guide.state, title: guide.title, description: guide.description, href: relocationGuidePath(guide),
      }))} />
    </section>
  </>;
}
