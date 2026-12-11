import type { EditorialDetails } from '@/lib/editorial';
import { EditorialInformation } from './EditorialInformation';
import type { ReactNode } from 'react';

export function PageHero({
  eyebrow,
  title,
  children,
  crumbs,
  className,
  editorial,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  crumbs?: ReactNode;
  className?: string;
  editorial?: EditorialDetails;
}) {
  return (
    <section className={className ? `page-hero ${className}` : 'page-hero'}>
      <div className="container-site py-12 md:py-16">
        {crumbs}
        <div className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 type-small font-semibold uppercase tracking-[0.2em] text-gold">
          {eyebrow}
        </div>
        <h1 className="mt-5 max-w-3xl text-ink-foreground">{title}</h1>
        <p className="mt-4 max-w-2xl text-ink-foreground/80">{children}</p>
        {editorial && <EditorialInformation {...editorial} />}
      </div>
    </section>
  );
}
