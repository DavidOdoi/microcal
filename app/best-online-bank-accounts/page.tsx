import type { Metadata } from 'next';
import { bestOnlineBankAccounts } from '@/content/best-online-bank-accounts';
import { onlineBankAccountsArticle, categoryArticlePath } from '@/lib/category-articles';
import { siteUrl } from '@/lib/editorial';

const { title, description, Body } = onlineBankAccountsArticle;
const canonical = siteUrl + categoryArticlePath(onlineBankAccountsArticle);

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: {
    title, description, url: canonical, type: 'article',
    publishedTime: bestOnlineBankAccounts.editorial.publishedOn,
  },
};

export default function BestOnlineBankAccountsPage() {
  return <Body />;
}
