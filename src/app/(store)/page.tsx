import { BestSellers } from "@/components/home/BestSellers";
import { GiftPacks } from "@/components/home/GiftPacks";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { TrustStrip } from "@/components/home/TrustStrip";
import { WholesaleBanner } from "@/components/home/WholesaleBanner";
import { getBestSellers, getPackages, getSiteSettings } from "@/lib/data";

export default async function HomePage() {
  const [bestSellers, packages, site] = await Promise.all([
    getBestSellers(),
    getPackages(),
    getSiteSettings(),
  ]);

  return (
    <>
      <Hero />
      <TrustStrip shopAddress={site.shopAddress} />
      <BestSellers products={bestSellers} />
      <WholesaleBanner packages={packages} />
      <GiftPacks />
      <HowItWorks />
    </>
  );
}
