import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('corrections-policy');

export default function Page() {
  return <EditorialPolicyPage slug="corrections-policy" />;
}
