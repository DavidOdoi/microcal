import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('affiliate-disclosure');

export default function Page() {
  return <EditorialPolicyPage slug="affiliate-disclosure" />;
}
