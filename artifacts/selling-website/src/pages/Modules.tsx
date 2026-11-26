// Routes "/modules" and "/modules/:persona" render the generated Genius V3 modules page.
import { useLocation } from 'wouter';
import ModulesV3 from './v3/ModulesV3';

export default function Modules() {
  const [location] = useLocation();
  return <ModulesV3 key={location} />;
}
