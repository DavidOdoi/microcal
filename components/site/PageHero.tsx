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
      <div className="container-site">
        {crumbs}
        <div className="page-hero-label">
          {eyebrow}
        </div>
        <h1>{title}</h1>
        <p className="page-hero-dek">{children}</p>
        {editorial && <EditorialInformation {...editorial} />}
      </div>
    </section>
  );
}
