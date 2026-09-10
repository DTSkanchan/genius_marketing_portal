import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { useEffect, type ComponentType } from 'react';
import { ThemeProvider, useTheme } from '@/components/ThemeProvider';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import ThemeChooser from '@/pages/ThemeChooser';

import Home from '@/pages/Home';
import HomeKaleido from '@/pages/HomeKaleido';
import HomeHuman from '@/pages/HomeHuman';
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

function RootPage() {
  const { theme } = useTheme();

  if (!theme) return <ThemeChooser />;
  if (theme === 'kaleido') return <HomeKaleido />;
  if (theme === 'human') return <HomeHuman />;
  return <Home />;
}

function ThemeHome({ theme, component: Component }: { theme: 'prism' | 'kaleido' | 'human'; component: ComponentType }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    setTheme(theme);
  }, [setTheme, theme]);

  return <Component />;
}

function RootRouter() {
  return (
    <Switch>
      <Route path="/prism">{() => <ThemeHome theme="prism" component={Home} />}</Route>
      <Route path="/kaleido">{() => <ThemeHome theme="kaleido" component={HomeKaleido} />}</Route>
      <Route path="/human-stories">{() => <ThemeHome theme="human" component={HomeHuman} />}</Route>
      <Route path="/" component={RootPage} />
      <Route path="/chooser" component={ThemeChooser} />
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
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <RootRouter />
            <ThemeSwitcher />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
