import { LanguageGate } from './language';
import Carnival from './portal';
import MobileAppPage from './mobile-app';
import { usePathname } from 'next/navigation';

// Same routing as the carnival site: the registration routes show the "register in the app" page.
function Routed() {
  const page = usePathname().split('/')[1] || '';
  return ['mobile-app', 'register', 'login', 'dashboard'].includes(page) ? <MobileAppPage /> : <Carnival />;
}

export default function App() {
  return <LanguageGate><Routed /></LanguageGate>;
}
