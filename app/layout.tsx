import './globals.css';
import { JsonLd } from '@/components/site/EditorialSchema';
import { davidOdoi, publisher, publisherId, siteUrl, schemaAuthor } from '@/lib/editorial';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader, type MenuCategory } from '@/components/site/SiteHeader';
import { categoryArticlePath, categoryArticles } from '@/lib/category-articles';
import { calculatorPath } from '@/lib/calculator-path';
import { publishedComparisons } from '@/content/comparisons/registry';
import { calculatorsIn, categories } from '@/lib/site-data';
import type { Metadata } from 'next';

const articleGroups = [
  { kind: 'guide', title: 'Guides' },
  { kind: 'best', title: 'Best picks' },
  { kind: 'vs', title: 'Comparisons' },
] as const;

const categoryParents: Partial<Record<string, string>> = {
  'student-loans': 'loans',
  'auto-loans': 'loans',
  'home-equity': 'mortgages',
  retirement: 'investments',
  debt: 'budgeting',
};

const menuCategories: MenuCategory[] = categories.map(({ slug, name }) => {
  const articles = categoryArticles.filter((article) => article.category === slug);
  const groups = [
    {
      title: 'Calculators',
      links: calculatorsIn(slug)
        .filter((calculator) => calculator.status === 'live')
        .map((calculator) => ({ title: calculator.name, href: calculatorPath(calculator) })),
    },
    ...articleGroups.map(({ kind, title }) => ({
      title,
      links: [
        ...articles.filter(article => article.kind === kind)
          .map(article => ({ title: article.title, href: categoryArticlePath(article) })),
        ...(kind === 'vs' ? publishedComparisons.filter(article => article.category?.slug === slug)
          .map(article => ({
            title: article.comparisonName ?? article.providers.map(provider => provider.name).join(' vs '),
            href: `/${article.slug}/`,
          })) : []),
      ],
    })),
  ];
  return {
    slug,
    name,
    groups: groups.filter((group) => group.links.length > 0),
  };
});

const menuSections = menuCategories.filter(({ slug }) => !categoryParents[slug]).map((category) => ({
  ...category,
  subcategories: menuCategories.filter(({ slug }) => categoryParents[slug] === category.slug),
}));

export const metadata: Metadata = {
  metadataBase: new URL('https://microfinancepost.com'),
  title: 'MicroFinancePost',
  description: 'Free calculators for mortgages, debt, budgeting, taxes, retirement and savings.',
  verification: { google: 'f3Vd7topcQTp-5X6zpLxNf8RNBpGoPfeDUwA7nLEeuk' },
  icons: {
    icon: [
      { url: '/favicon.ico?v=money-1', type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64 128x128 256x256' },
      { url: '/favicon.png?v=money-1', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon.ico?v=money-1',
    apple: [{ url: '/apple-touch-icon.png?v=money-1', type: 'image/png', sizes: '180x180' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader sections={menuSections} />
        <main>{children}</main>
        <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Organization', '@id': publisherId, name: publisher.name, url: siteUrl, founder: schemaAuthor(davidOdoi) }} />
        <SiteFooter />
      </body>
    </html>
  );
}
