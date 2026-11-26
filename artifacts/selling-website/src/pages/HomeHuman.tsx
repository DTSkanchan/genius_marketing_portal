import { useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeClients } from '@/components/home/HomeClients';
import { HomeFeatures, HomeStory } from '@/components/home/HomeFeatures';
import { HomeModulesExplorer } from '@/components/home/HomeModulesExplorer';
import { HomePricing } from '@/components/home/HomePricing';
import { HomeWhyUs } from '@/components/home/HomeWhyUs';
import { HomeDifference } from '@/components/home/HomeDifference';
import { HomeIntegrations } from '@/components/home/HomeIntegrations';
import { HomeResources } from '@/components/home/HomeResources';
import { HomeTestimonials } from '@/components/home/HomeTestimonials';
import { HomeContact } from '@/components/home/HomeContact';

/* Home body follows the Genius V3 section order. */
export default function HomeHuman() {
  useEffect(() => {
    if (!window.location.hash) return;
    const id = window.location.hash.slice(1);
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 150);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <AppLayout>
      <div className="v3-home hv3-home">
        <HomeHero />
        <HomeClients />
        <HomeFeatures />
        <HomeStory />
        <HomeModulesExplorer />
        <HomePricing />
        <HomeWhyUs />
        <HomeDifference />
        <HomeIntegrations />
        <HomeResources />
        <HomeTestimonials />
        <HomeContact />
      </div>
    </AppLayout>
  );
}
