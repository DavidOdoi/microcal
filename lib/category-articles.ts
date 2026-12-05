import type { ComponentType } from 'react';
import { CaliforniaCreditUnions, californiaCreditUnionsContent } from '@/components/articles/CaliforniaCreditUnions';
import { CheckingAccountComparison, checkingAccountsContent, NoFeeCheckingAccountComparison, noFeeCheckingContent } from '@/components/articles/CheckingAccountComparison';
import { CheckingAccountBonuses, checkingBonusMetadata } from '@/components/articles/CheckingAccountBonuses';
import { MoneyMarketAccounts, moneyMarketContent } from '@/components/articles/MoneyMarketAccounts';
import { OnlineBankAccounts, onlineBankAccountsContent } from '@/components/articles/OnlineBankAccounts';
import { InvoicingSoftwareComparison } from '@/components/articles/InvoicingSoftwareComparison';

export const articleLabels = {
  guide: 'Guide',
  best: 'Best picks',
  vs: 'Comparison',
};

interface CategoryArticle {
  category: string;
  slug: string;
  kind: keyof typeof articleLabels;
  title: string;
  description: string;
  permalink?: `/${string}/`;
  Body: ComponentType;
}

export const checkingAccountsArticle: CategoryArticle = {
  category: 'savings',
  slug: 'best-banks-for-checking-accounts',
  permalink: checkingAccountsContent.path,
  kind: 'best',
  title: checkingAccountsContent.title,
  description: checkingAccountsContent.description,
  Body: CheckingAccountComparison,
};

export const noFeeCheckingArticle: CategoryArticle = {
  category: noFeeCheckingContent.category.slug,
  slug: 'best-banks-for-checking-accounts-with-no-fees',
  permalink: noFeeCheckingContent.path,
  kind: 'best',
  title: noFeeCheckingContent.title,
  description: noFeeCheckingContent.description,
  Body: NoFeeCheckingAccountComparison,
};

export const onlineBankAccountsArticle: CategoryArticle = {
  category: onlineBankAccountsContent.category.slug,
  slug: 'best-online-bank-account',
  permalink: onlineBankAccountsContent.path,
  kind: 'best',
  title: onlineBankAccountsContent.title,
  description: onlineBankAccountsContent.description,
  Body: OnlineBankAccounts,
};

export const moneyMarketArticle: CategoryArticle = {
  category: moneyMarketContent.category.slug,
  slug: 'best-interest-money-market-accounts',
  permalink: moneyMarketContent.path,
  kind: 'best',
  title: moneyMarketContent.title,
  description: moneyMarketContent.description,
  Body: MoneyMarketAccounts,
};

export const checkingBonusArticle: CategoryArticle = {
  category: 'savings',
  slug: 'best-bonus-for-opening-checking-account',
  permalink: checkingBonusMetadata.path,
  kind: 'best',
  title: checkingBonusMetadata.title,
  description: checkingBonusMetadata.description,
  Body: CheckingAccountBonuses,
};

export const invoicingSoftwareArticle: CategoryArticle = {
  category: 'business',
  slug: 'best-invoicing-software-for-small-businesses',
  permalink: '/best-invoicing-software-for-small-businesses/',
  kind: 'best',
  title: '7 Best Invoicing Software for Small Businesses in 2026',
  description: 'Compare seven invoicing tools for small businesses, including Zoho Invoice, Wave, and QuickBooks. See starting prices, payment fees, and best uses.',
  Body: InvoicingSoftwareComparison,
};

export const californiaCreditUnionsArticle: CategoryArticle = {
  category: californiaCreditUnionsContent.category.slug,
  slug: 'best-credit-unions-in-california',
  permalink: californiaCreditUnionsContent.path,
  kind: 'best',
  title: californiaCreditUnionsContent.title,
  description: californiaCreditUnionsContent.description,
  Body: CaliforniaCreditUnions,
};

// Register complete articles with an existing category slug and a slug distinct from calculator slugs.
export const categoryArticles: CategoryArticle[] = [checkingAccountsArticle, noFeeCheckingArticle, onlineBankAccountsArticle, moneyMarketArticle, checkingBonusArticle, invoicingSoftwareArticle, californiaCreditUnionsArticle];

export function categoryArticlePath({ category, slug, permalink }: CategoryArticle) {
  return permalink ?? `/${category}/${slug}/`;
}
