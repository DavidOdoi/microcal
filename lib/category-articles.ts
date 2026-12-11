import type { ComponentType } from 'react';
import { bestOnlineBankAccounts } from '@/content/best-online-bank-accounts';
import { OnlineBankAccounts } from '@/components/articles/OnlineBankAccounts';
import { CaliforniaCreditUnions, californiaCreditUnionsContent } from '@/components/articles/CaliforniaCreditUnions';
import { CheckingAccountComparison } from '@/components/articles/CheckingAccountComparison';
import { bestRoundups } from '@/lib/best-roundups';

export const articleLabels = {
  guide: 'Guide',
  best: 'Best picks',
  vs: 'Comparison',
};

type CategoryArticle = {
  category: string;
  slug: string;
  kind: keyof typeof articleLabels;
  title: string;
  description: string;
} & (
  | { permalink: `/${string}/`; Body?: ComponentType }
  | { permalink?: undefined; Body: ComponentType }
);

export const checkingAccountsArticle = {
  category: 'savings',
  slug: 'best-banks-for-checking-accounts',
  permalink: '/best-banks-for-checking-accounts/',
  kind: 'best',
  title: '5 Best Banks for Checking Accounts in 2026',
  description: 'Discover the best banks for checking accounts in 2026. Compare SoFi, Capital One, Ally, Chase, and Wells Fargo for fees, APYs, and ATM access.',
  Body: CheckingAccountComparison,
} satisfies CategoryArticle;

export const californiaCreditUnionsArticle = {
  category: californiaCreditUnionsContent.category.slug,
  slug: 'best-credit-unions-in-california',
  permalink: californiaCreditUnionsContent.path,
  kind: 'best',
  title: californiaCreditUnionsContent.title,
  description: californiaCreditUnionsContent.description,
  Body: CaliforniaCreditUnions,
} satisfies CategoryArticle;

export const onlineBankAccountsArticle = {
  category: bestOnlineBankAccounts.category.slug,
  slug: 'best-online-bank-accounts',
  permalink: bestOnlineBankAccounts.path,
  kind: 'best',
  title: bestOnlineBankAccounts.title,
  description: bestOnlineBankAccounts.description,
  Body: OnlineBankAccounts,
} satisfies CategoryArticle;

// Register complete articles with an existing category slug and a slug distinct from calculator slugs.
export const categoryArticles: CategoryArticle[] = [
  checkingAccountsArticle,
  californiaCreditUnionsArticle,
  onlineBankAccountsArticle,
  ...bestRoundups.map(({ category, slug, path, title, description }) => ({
    category: category.slug, slug, permalink: path, kind: 'best' as const, title, description,
  })),
];

export function categoryArticlePath({ category, slug, permalink }: CategoryArticle) {
  return permalink ?? `/${category}/${slug}/`;
}
