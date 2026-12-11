import { EditorialPolicyPage, policyMetadata } from '@/components/site/EditorialPolicyPage';

export const metadata = policyMetadata('calculator-methodology');

export default function Page() {
  return <EditorialPolicyPage slug="calculator-methodology" />;
}
