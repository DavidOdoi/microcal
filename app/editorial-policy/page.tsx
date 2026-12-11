import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('editorial-policy');

export default function Page() {
  return <EditorialPolicyPage slug="editorial-policy" />;
}
