import { useEffect, useState } from 'react';
import { feature } from 'topojson-client';
import type { FeatureCollection, Geometry } from 'geojson';
import type { Topology } from 'topojson-specification';
import type { CountryFeature } from './Globe';

/** Country shapes, loaded lazily so the ~100 KB TopoJSON stays out of the main bundle. */
export default function useCountryShapes() {
  const [features, setFeatures] = useState<CountryFeature[]>([]);
  useEffect(() => {
    let cancelled = false;
    import('world-atlas/countries-110m.json').then((mod) => {
      if (cancelled) return;
      const topology = (mod.default ?? mod) as unknown as Topology;
      const collection = feature(
        topology,
        topology.objects.countries,
      ) as unknown as FeatureCollection<Geometry, { name: string }>;
      setFeatures(collection.features);
    });
    return () => { cancelled = true; };
  }, []);
  return features;
}
