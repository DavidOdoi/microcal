export const siteUrl = 'https://microfinancepost.com';
export const publisherId = `${siteUrl}/#organization`;

export type EditorialAuthor = {
  name: string;
  type: 'Organization' | 'Person';
  path?: string;
  title?: string;
  photo?: { src: string; width: number; height: number };
  biography?: string;
  qualifications?: readonly string[];
  expertise?: readonly string[];
  profiles?: readonly { label: string; url: string }[];
  articles?: readonly { label: string; href: string }[];
};

export type EditorialDetails = {
  author?: EditorialAuthor;
  publishedOn?: string;
  updatedOn?: string;
  verifiedOn?: string;
  reviewer?: { name: string; credential?: string; url?: string };
  methodologyHref?: string;
  affiliate?: boolean;
};

export type SourceCitation = {
  organization: string;
  title: string;
  url: string;
  claim?: string;
  accessedOn?: string;
  verifiedOn?: string;
  researchDate?: string;
  effectiveOn?: string;
  conditions?: string;
  needsVerification?: boolean;
};

export const publisher = {
  name: 'MicroFinancePost', type: 'Organization', path: '/about/',
} satisfies EditorialAuthor;

export const davidOdoi: EditorialAuthor & { path: '/authors/david-odoi/'; title: string } = {
  name: 'David Odoi',
  type: 'Person',
  path: '/authors/david-odoi/',
  title: 'Founder and finance analyst',
  biography: 'David Odoi is a finance analyst and the founder of MicroFinancePost. His work focuses on financial calculators and research that help readers understand borrowing, savings and other personal finance decisions.',
  expertise: ['Financial analysis', 'Financial calculators', 'Personal finance research'],
};

export const editorialDestinations = [
  { href: '/about/', label: 'About Us' },
  { href: '/editorial-policy/', label: 'Editorial Policy' },
  { href: '/fact-checking-policy/', label: 'Fact-Checking Policy' },
  { href: '/corrections-policy/', label: 'Corrections Policy' },
  { href: '/affiliate-disclosure/', label: 'Affiliate Disclosure' },
  { href: '/methodology/', label: 'Research Methodology' },
  { href: '/calculator-methodology/', label: 'Calculator Methodology' },
] as const;

export function schemaAuthor(author = publisher as EditorialAuthor) {
  if (author.type === 'Organization' && author.name === publisher.name) {
    return { '@id': publisherId, '@type': 'Organization', name: publisher.name, url: siteUrl + publisher.path };
  }
  const url = author.path && new URL(author.path, siteUrl).href;
  return {
    '@type': author.type, name: author.name, ...(url && { url, '@id': `${url}#${author.type.toLowerCase()}` }),
  };
}
