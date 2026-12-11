import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('fact-checking-policy');

export default function Page() {
  return <EditorialPolicyPage slug="fact-checking-policy" />;
}
