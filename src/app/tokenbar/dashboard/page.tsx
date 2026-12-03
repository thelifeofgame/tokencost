import TokenBarDashboard from '@/components/tokenbar/TokenBarDashboard';
import { getTokenBarPrices, tokenBarMetadata } from '@/lib/tokenbar-site';

export const metadata = tokenBarMetadata('en', true);

export default function TokenBarDashboardPage() {
  return <TokenBarDashboard language="en" prices={getTokenBarPrices()} />;
}
