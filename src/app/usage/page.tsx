import type { Metadata } from 'next';
import UsageBill from '@/components/UsageBill';
import { usageMetadata } from '@/lib/usage-seo';

export const metadata: Metadata = usageMetadata('en');

export default function UsagePage() {
  return <UsageBill />;
}
