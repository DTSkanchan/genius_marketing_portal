import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import Home from '@/pages/Home';
import Modules from '@/pages/Modules';
import Pricing from '@/pages/Pricing';
import Compare from '@/pages/Compare';
import Contact from '@/pages/Contact';
import Resources from '@/pages/Resources';
import Demo from '@/pages/Demo';
import Trial from '@/pages/Trial';
import Checkout from '@/pages/Checkout';
import { Privacy, Terms } from '@/pages/Legal';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/modules" component={Modules} />
      <Route path="/modules/:persona" component={Modules} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/compare" component={Compare} />
      <Route path="/resources" component={Resources} />
      <Route path="/demo" component={Demo} />
      <Route path="/trial" component={Trial} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/contact" component={Contact} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
