import TokenBarLanding from '@/components/tokenbar/TokenBarLanding';
import { tokenBarMetadata } from '@/lib/tokenbar-site';

export const metadata = tokenBarMetadata('zh-CN');

export default function TokenBarLandingPage() {
  return <TokenBarLanding language="zh-CN" />;
}
