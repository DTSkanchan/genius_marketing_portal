import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import HomeHuman from '@/pages/HomeHuman';
import SoftPinkPreview from '@/pages/SoftPinkPreview';
import { GeniusNavyPreview, NavyWarmPreview } from '@/pages/PalettePreview';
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
import PortalDashboard from '@/pages/portal/Dashboard';
import PortalInvoices from '@/pages/portal/Invoices';
import PortalSubscription from '@/pages/portal/Subscription';
import PortalUsers from '@/pages/portal/Users';
import { Privacy, Terms } from '@/pages/Legal';

const queryClient = new QueryClient();

function RootRouter() {
  return (
    <Switch>
      <Route path="/" component={HomeHuman} />
      <Route path="/soft-pink" component={SoftPinkPreview} />
      <Route path="/preview/soft-pink" component={SoftPinkPreview} />
      <Route path="/preview/genius-navy" component={GeniusNavyPreview} />
      <Route path="/preview/navy-warm" component={NavyWarmPreview} />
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
      <Route path="/portal/login" component={PortalLogin} />
      <Route path="/portal/dashboard">{() => <PortalLayout><PortalDashboard /></PortalLayout>}</Route>
      <Route path="/portal/invoices">{() => <PortalLayout><PortalInvoices /></PortalLayout>}</Route>
      <Route path="/portal/subscription">{() => <PortalLayout><PortalSubscription /></PortalLayout>}</Route>
      <Route path="/portal/users">{() => <PortalLayout><PortalUsers /></PortalLayout>}</Route>
      <Route component={NotFound} />
    </Switch>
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
