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
  title: 'Founder and software developer',
  biography: 'David Odoi founded MicroFinancePost. He has a computer science background and focuses on building financial calculators and researching financial information for readers.',
  qualifications: ['Background in computer science'],
  expertise: ['Financial calculator development', 'Software development', 'Financial information research'],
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
