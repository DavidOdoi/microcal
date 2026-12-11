import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('methodology');

export default function Page() {
  return <EditorialPolicyPage slug="methodology" />;
}
