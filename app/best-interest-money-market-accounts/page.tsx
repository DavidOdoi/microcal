import type { Metadata } from 'next';
import { categoryArticlePath, moneyMarketArticle } from '@/lib/category-articles';

const article = moneyMarketArticle;
const title = '5 Best High-Interest Money Market Accounts';
const canonical = `https://microfinancepost.com${categoryArticlePath(article)}`;

export const metadata: Metadata = {
  title,
  description: article.description,
  alternates: { canonical },
  openGraph: { title, description: article.description, url: canonical, type: 'article' },
  twitter: { card: 'summary', title, description: article.description },
};

export default function BestMoneyMarketAccountsPage() {
  const { Body } = article;
  return <Body />;
}
