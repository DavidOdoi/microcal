import type { Metadata } from 'next';
import { categoryArticlePath, checkingBonusArticle } from '@/lib/category-articles';

const article = checkingBonusArticle;
const title = '5 Best Checking Account Bonuses: December 2026';
const canonical = `https://microfinancepost.com${categoryArticlePath(article)}`;

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title,
  description: article.description,
  alternates: { canonical },
  openGraph: { title, description: article.description, url: canonical, type: 'article' },
  twitter: { card: 'summary', title, description: article.description },
};

export default function BestCheckingBonusPage() {
  const { Body } = article;
  return <Body />;
}
