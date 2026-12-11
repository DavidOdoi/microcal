import type { Metadata } from 'next';
import type { RoundupArticleContent } from '@/components/articles/RoundupArticle';
import drafts from '@/content/best-roundups.json';
import { publisher, siteUrl } from '@/lib/editorial';

const publicationDate = '2026-12-11';
const invoicingSlug = 'best-invoicing-software-for-small-businesses';

type BestRoundup = RoundupArticleContent & { slug: string; seoTitle: string; keywords: string[] };

export const bestRoundups: BestRoundup[] = drafts.map(draft => {
  const slug = draft.path.slice(1, -1);
  return {
    ...draft,
    slug,
    path: `/${slug}/`,
    editorial: {
      label: draft.editorialLabel,
      author: publisher,
      publishedOn: slug === invoicingSlug ? '2026-11-23' : publicationDate,
      updatedOn: slug === invoicingSlug ? publicationDate : undefined,
      methodologyHref: '#methodology',
    },
    research: {
      ...draft.research,
      category: draft.research.category as NonNullable<RoundupArticleContent['research']>['category'],
    },
    picks: draft.picks.map(pick => ({ ...pick, eligibility: pick.eligibility ?? undefined })),
  };
});

const roundupsBySlug = new Map(bestRoundups.map(article => [article.slug, article]));

export function getBestRoundup(slug: string) {
  return roundupsBySlug.get(slug);
}

export function bestRoundupMetadata({ path, seoTitle, description, editorial }: BestRoundup): Metadata {
  const canonical = siteUrl + path;
  return {
    title: seoTitle,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      title: seoTitle,
      description,
      url: canonical,
      publishedTime: editorial.publishedOn,
      modifiedTime: editorial.updatedOn,
    },
  };
}
