import type { Metadata } from 'next';
import { categoryArticlePath, checkingAccountsArticle } from '@/lib/category-articles';

const article = checkingAccountsArticle;
const path = categoryArticlePath(article);
const canonical = `https://microfinancepost.com${path}`;

export const metadata: Metadata = {
  title: 'Best Banks for Checking Accounts: Fees & Features Compared',
  description: article.description,
  alternates: { canonical },
  openGraph: { title: article.title, description: article.description, url: canonical, type: 'article' },
  twitter: { card: 'summary', title: article.title, description: article.description },
};

export default function BestCheckingAccountsPage() {
  const { Body } = article;
  return <Body />;
}
