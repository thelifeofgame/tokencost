import TokenBarLanding from '@/components/tokenbar/TokenBarLanding';
import { tokenBarMetadata } from '@/lib/tokenbar-site';

export const metadata = tokenBarMetadata('en');

export default function TokenBarLandingPage() {
  return <TokenBarLanding language="en" />;
}
