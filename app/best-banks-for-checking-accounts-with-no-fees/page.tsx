import type { Metadata } from 'next';
import { categoryArticlePath, noFeeCheckingArticle } from '@/lib/category-articles';

const article = noFeeCheckingArticle;
const title = 'Best Banks for Checking Accounts With No Fees';
const canonical = `https://microfinancepost.com${categoryArticlePath(article)}`;

export const metadata: Metadata = {
  title,
  description: article.description,
  alternates: { canonical },
  openGraph: { title, description: article.description, url: canonical, type: 'article' },
  twitter: { card: 'summary', title, description: article.description },
};

export default function NoFeeCheckingAccountsPage() {
  const { Body } = article;
  return <Body />;
}
