import React from 'react';
import { useLoadScript, type LoadScriptProps } from '@react-google-maps/api';
import type { PostMeta } from '@/lib/blog-meta';
import HeaderComponent from '../components/Headers/GreyHeader';
import WorldHero from '../components/Hero/WorldHero';
import FeatureSection from '../components/Home/FeatureSection';
import DestinationGrid from '../components/Home/DestinationGrid';
import GuidesInHome from '../components/Home/GuidesInHome';
import CategoryAreaInHome from './CategoryInHome';
import ArticlesInHome from '../components/ArticlesInHome';
import CallToAction from '../components/Home/CallToAction';
import Footer from '../components/Footer';
import type { LatLng } from '../types';

const DEFAULT_LAT_LNG: LatLng = { lat: 25.03746, lng: 121.564558 };

// The hero's country panel uses Places autocomplete and the geocoder.
const libraries: LoadScriptProps['libraries'] = ['places'];

interface HomeProps {
  currentLatLng?: LatLng;
  guidePosts?: PostMeta[];
}

function Home({ currentLatLng = DEFAULT_LAT_LNG, guidePosts = [] }: HomeProps) {
  useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries,
  });

  return (
    <>
      <HeaderComponent />
      <WorldHero />
      {/* One continuous backdrop for every section below the hero. */}
      <div className="relative overflow-clip">
        <div className="pointer-events-none absolute inset-[0] -z-0">
          <div className="absolute -left-[200px] top-[5%] h-[520px] w-[520px] rounded-full bg-[var(--holo-a)] opacity-[0.12] blur-[120px]" />
          <div className="absolute -right-[220px] top-[32%] h-[560px] w-[560px] rounded-full bg-[var(--holo-c)] opacity-[0.10] blur-[130px]" />
          <div className="absolute -left-[160px] top-[62%] h-[480px] w-[480px] rounded-full bg-[var(--holo-b)] opacity-[0.12] blur-[120px]" />
        </div>
        <div className="relative">
          <FeatureSection />
          <GuidesInHome posts={guidePosts} />
          <DestinationGrid />
          <CategoryAreaInHome currentLatLng={currentLatLng} />
          <ArticlesInHome />
          <CallToAction />
        </div>
      </div>
      <Footer />
    </>
  );
}

export default Home;
