import type { Metadata } from 'next';
import { categoryArticlePath, onlineBankAccountsArticle } from '@/lib/category-articles';

const article = onlineBankAccountsArticle;
const title = '5 Best Online Bank Accounts: Fees and Features Compared';
const canonical = `https://microfinancepost.com${categoryArticlePath(article)}`;

export const metadata: Metadata = {
  title,
  description: article.description,
  alternates: { canonical },
  openGraph: { title, description: article.description, url: canonical, type: 'article' },
  twitter: { card: 'summary', title, description: article.description },
};

export default function BestOnlineBankAccountsPage() {
  const { Body } = article;
  return <Body />;
}
