import TokenBarDashboard from '@/components/tokenbar/TokenBarDashboard';
import { getTokenBarPrices, tokenBarMetadata } from '@/lib/tokenbar-site';

export const metadata = tokenBarMetadata('zh-CN', true);

export default function TokenBarDashboardPage() {
  return <TokenBarDashboard language="zh-CN" prices={getTokenBarPrices()} />;
}
