import Image from 'next/image';
import Link from 'next/link';
import type { EditorialDetails, SourceCitation } from '@/lib/editorial';

const editorialDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

export function EditorialDate({ date }: { date: string }) {
  return <time dateTime={date}>{editorialDate.format(new Date(date))}</time>;
}

export function EditorialInformation({ author, publishedOn, updatedOn, verifiedOn, reviewer, methodologyHref = '/methodology/', affiliate }: EditorialDetails) {
  return <div className="editorial-information">
    {(author || publishedOn || updatedOn || verifiedOn || reviewer) && <div className="editorial-byline">
      {author?.photo && <Image {...author.photo} alt="" />}
      {author && <span>By {author.path ? <Link href={author.path}>{author.name}</Link> : author.name}</span>}
      {publishedOn && <span>Published <EditorialDate date={publishedOn} /></span>}
      {updatedOn && <span>Updated <EditorialDate date={updatedOn} /></span>}
      {verifiedOn && <span>Verified <EditorialDate date={verifiedOn} /></span>}
      {reviewer && <span>Reviewed by {reviewer.url ? <a href={reviewer.url}>{reviewer.name}</a> : reviewer.name}{reviewer.credential && `, ${reviewer.credential}`}</span>}
    </div>}
    <nav className="editorial-links" aria-label="Editorial information">
      <Link href="/editorial-policy/">Editorial policy</Link>
      <Link href={methodologyHref}>Research methodology</Link>
      {affiliate && <Link href="/affiliate-disclosure/">Affiliate disclosure</Link>}
    </nav>
  </div>;
}

export function InlineCitation({ citation }: { citation: SourceCitation }) {
  return <span className="editorial-citation">
    {' '}<a href={citation.url}>{citation.title}</a>
    {citation.needsVerification && ' · Verification pending'}
  </span>;
}

export function EditorialSources({ sources }: { sources: readonly SourceCitation[] }) {
  if (!sources.length) return null;
  return <ul className="editorial-sources">
    {sources.map((source, index) => <li key={`${source.url}-${index}`}>
      <strong>{source.organization}</strong> · <a href={source.url}>{source.title}</a>
      {source.claim && <p>{source.claim}</p>}
      {source.conditions && <p>{source.conditions}</p>}
      {(source.accessedOn || source.researchDate || source.effectiveOn || source.verifiedOn || source.needsVerification) && <p>
        {source.accessedOn && <>Accessed <EditorialDate date={source.accessedOn} />. </>}
        {source.researchDate && <>Research dated <EditorialDate date={source.researchDate} />. </>}
        {source.effectiveOn && <>Effective <EditorialDate date={source.effectiveOn} />. </>}
        {source.verifiedOn && <>Verified <EditorialDate date={source.verifiedOn} />. </>}
        {source.needsVerification && 'Verification pending.'}
      </p>}
    </li>)}
  </ul>;
}
