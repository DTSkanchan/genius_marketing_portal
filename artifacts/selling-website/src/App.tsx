import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { applyPageMeta } from '@/lib/page-meta';
import HomeHuman from '@/pages/HomeHuman';
import Modules from '@/pages/Modules';
import Pricing from '@/pages/Pricing';
import Compare from '@/pages/Compare';
import Contact from '@/pages/Contact';
import Resources from '@/pages/Resources';
import Demo from '@/pages/Demo';
import Trial from '@/pages/Trial';
import Checkout from '@/pages/Checkout';
import PortalLayout from '@/pages/portal/PortalLayout';
import PortalLogin from '@/pages/portal/Login';
import NewsletterUnsubscribe from '@/pages/NewsletterUnsubscribe';
import { Privacy, Terms } from '@/pages/Legal';

const queryClient = new QueryClient();

function RouteMetaSync() {
  const [location] = useLocation();
  useEffect(() => {
    applyPageMeta(location);
  }, [location]);
  return null;
}

function RootRouter() {
  return (
    <>
      <RouteMetaSync />
      <Switch>
      <Route path="/" component={HomeHuman} />
      <Route path="/modules" component={Modules} />
      <Route path="/modules/:persona" component={Modules} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/compare" component={Compare} />
      <Route path="/resources" component={Resources} />
      <Route path="/demo" component={Demo} />
      <Route path="/trial" component={Trial} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/contact" component={Contact} />
      <Route path="/newsletter/unsubscribe" component={NewsletterUnsubscribe} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/portal/login" component={PortalLogin} />
      <Route path="/portal/dashboard">{() => <PortalLayout view="dashboard" />}</Route>
      <Route path="/portal/invoices">{() => <PortalLayout view="invoices" />}</Route>
      <Route path="/portal/subscription">{() => <PortalLayout view="subscription" />}</Route>
      <Route path="/portal/users">{() => <PortalLayout view="users" />}</Route>
      <Route component={NotFound} />
    </Switch>
    </>
  );
}

function App() {
  return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <RootRouter />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
  );
}

export default App;
