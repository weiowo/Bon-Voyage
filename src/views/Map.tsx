import React, {
  useRef, useCallback, useEffect, useState,
} from 'react';
import {
  GoogleMap, useLoadScript,
} from '@react-google-maps/api';
import type { Updater } from 'use-immer';
import { useTheme } from 'next-themes';
import useMediaQuery from '@/lib/useMediaQuery';
import darkMapStyles from '@/lib/map-styles';
import Search from './Search';
import type {
  LatLng, RouteInfo, Schedule, SchedulePlace,
} from '../types';

const DAY_COLORS = ['#8b6cff', '#22c3e6', '#f0569e', '#f5a524', '#34c38f', '#ff7a59'];

/** Teardrop map pin with a number, as an SVG data URL. */
function numberedPin(n: number, color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 34 42">
    <path d="M17 41C17 41 32 25.5 32 16A15 15 0 0 0 2 16C2 25.5 17 41 17 41Z" fill="${color}" stroke="white" stroke-width="2.5"/>
    <text x="17" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="white">${n}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

let service: google.maps.places.PlacesService;

const options = {
  disableDefaultUI: true,
  zoomControl: true,
};

const center = {
  lat: 25.105497,
  lng: 121.597366,
};

interface MapProps {
  setRecommendList?: (places: google.maps.places.PlaceResult[]) => void;
  onClickClose?: () => void;
  active?: boolean;
  setSelected?: (place: google.maps.places.AutocompletePrediction) => void;
  scheduleData?: Schedule;
  setDuration?: Updater<RouteInfo>;
  setDistance?: Updater<RouteInfo>;
  mapDisplay?: boolean;
  /** Which trip day's route to draw. */
  dayIndex?: number;
}

const noop = () => {};

function Map({
  setRecommendList = noop, onClickClose = noop,
  active = false, setSelected = noop, scheduleData, setDuration = noop, setDistance = noop,
  mapDisplay = false, dayIndex = 0,
}: MapProps) {
  const isSmallScreen = useMediaQuery('(max-width: 800px)');
  const { resolvedTheme } = useTheme();
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });
  const mapRef = useRef<google.maps.Map | undefined>(undefined);

  const mapContainerStyle: React.CSSProperties = {
    height: 'calc( 100vh - 60px)',
    width: '55vw',
    position: 'absolute',
  };

  const smallScreenMapContainerStyle: React.CSSProperties = {
    height: '100vh',
    position: 'fixed',
    top: 0,
    bottom: 0,
    width: '100vw',
    display: mapDisplay ? 'block' : 'none',
  };

  const [mapReady, setMapReady] = useState(false);
  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    setMapReady(true);
  }, []);

  const panTo = useCallback(({ lat, lng }: LatLng) => {
    if (!mapRef.current) return;
    mapRef.current.panTo({ lat, lng });
    mapRef.current.setZoom(12);

    const request = {
      location: { lat, lng },
      radius: 1500,
      type: 'tourist_attraction',
    };

    function callback(
      results: google.maps.places.PlaceResult[] | null,
      status: `${google.maps.places.PlacesServiceStatus}`,
    ) {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        setRecommendList(results);
      }
    }

    service = new google.maps.places.PlacesService(mapRef.current);
    service.nearbySearch(request, callback);
  }, [setRecommendList]);

  // Draws the selected day's route: one Directions request with waypoints,
  // numbered markers, and the map fitted to the route. Everything drawn for
  // the previous day is removed first.
  const overlays = useRef<{
    renderer?: google.maps.DirectionsRenderer;
    markers: google.maps.Marker[];
  }>({ markers: [] });
  const [dayTotals, setDayTotals] = useState<{ km: number; minutes: number; stops: number }>();
  const dayPlaces = scheduleData?.trip_days[dayIndex]?.places ?? [];
  // Only re-request when the stops themselves change, not on every edit (e.g. stay time).
  const routeKey = JSON.stringify(dayPlaces.map((p) => p.place_id ?? p.place_address));

  useEffect(() => {
    const map = mapRef.current;
    if (!isLoaded || !mapReady || !map) return undefined;
    const { current } = overlays;
    current.renderer?.setMap(null);
    current.markers.forEach((m) => m.setMap(null));
    current.markers = [];
    setDayTotals(undefined);

    const stops: SchedulePlace[] = JSON.parse(routeKey).map((key: string) => (
      dayPlaces.find((p) => (p.place_id ?? p.place_address) === key)
    )).filter((p: SchedulePlace | undefined): p is SchedulePlace => (
      Boolean(p?.place_address || p?.place_id)
    ));
    if (stops.length === 0) return undefined;

    const toLocation = (p: SchedulePlace): string | google.maps.Place => (
      p.place_id ? { placeId: p.place_id } : p.place_address
    );
    const color = DAY_COLORS[dayIndex % DAY_COLORS.length];
    let cancelled = false;

    const addMarker = (position: google.maps.LatLng, index: number, title: string) => {
      current.markers.push(new google.maps.Marker({
        map,
        position,
        title,
        zIndex: 10 + index,
        icon: {
          url: numberedPin(index + 1, color),
          scaledSize: new google.maps.Size(34, 42),
          anchor: new google.maps.Point(17, 40),
        },
      }));
    };

    if (stops.length === 1) {
      new google.maps.Geocoder().geocode(
        stops[0].place_id ? { placeId: stops[0].place_id } : { address: stops[0].place_address },
      ).then(({ results }) => {
        const loc = results[0]?.geometry.location;
        if (cancelled || !loc) return;
        addMarker(loc, 0, stops[0].place_title);
        map.panTo(loc);
        map.setZoom(14);
      }).catch(() => {});
      return () => { cancelled = true; };
    }

    new google.maps.DirectionsService().route({
      origin: toLocation(stops[0]),
      destination: toLocation(stops[stops.length - 1]),
      waypoints: stops.slice(1, -1).map((p) => ({ location: toLocation(p), stopover: true })),
      travelMode: google.maps.TravelMode.DRIVING,
    }, (result, status) => {
      if (cancelled || status !== 'OK' || !result) return;
      const route = result.routes[0];
      current.renderer = new google.maps.DirectionsRenderer({
        map,
        directions: result,
        suppressMarkers: true,
        preserveViewport: true,
        polylineOptions: { strokeColor: color, strokeWeight: 6, strokeOpacity: 0.9 },
      });
      route.legs.forEach((leg, i) => addMarker(leg.start_location, i, stops[i].place_title));
      const lastLeg = route.legs[route.legs.length - 1];
      addMarker(lastLeg.end_location, route.legs.length, stops[stops.length - 1].place_title);
      if (route.bounds) map.fitBounds(route.bounds, 60);

      setDistance((draft) => { draft[dayIndex] = route.legs.map((leg) => leg.distance?.text ?? ''); });
      setDuration((draft) => { draft[dayIndex] = route.legs.map((leg) => leg.duration?.text ?? ''); });
      setDayTotals({
        km: route.legs.reduce((sum, leg) => sum + (leg.distance?.value ?? 0), 0) / 1000,
        minutes: route.legs.reduce((sum, leg) => sum + (leg.duration?.value ?? 0), 0) / 60,
        stops: stops.length,
      });
    });
    return () => { cancelled = true; };
    // dayPlaces is read through routeKey so edits that don't move stops skip the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, mapReady, routeKey, dayIndex, setDistance, setDuration]);

  if (!isLoaded) return null;

  return (
    <div>
      {isLoaded && (
        <Search
          panTo={panTo}
          active={active}
          setSelected={setSelected}
          onClickClose={onClickClose}
        />
      )}
      <div className="relative">
        {dayTotals && (
          <div className="pointer-events-none absolute left-[16px] top-[16px] z-[5] flex items-center gap-[12px] rounded-[16px] border border-solid border-border bg-glass px-[14px] py-[10px] text-[13px] font-semibold text-foreground shadow-card backdrop-blur-md max-tablet:hidden">
            <span className="rounded-full px-[10px] py-[2px] text-white" style={{ background: DAY_COLORS[dayIndex % DAY_COLORS.length] }}>
              {`Day ${dayIndex + 1}`}
            </span>
            <span>{`${dayTotals.stops} stops`}</span>
            <span>{`${dayTotals.km.toFixed(1)} km`}</span>
            <span>{`${Math.round(dayTotals.minutes)} min`}</span>
          </div>
        )}
        <GoogleMap
          id="map"
          mapContainerStyle={isSmallScreen
            ? smallScreenMapContainerStyle : mapContainerStyle}
          zoom={10}
          center={center}
          options={{
            ...options,
            styles: resolvedTheme === 'dark' ? darkMapStyles : null,
            // Keep the zoom buttons clear of the floating chat button.
            zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
          }}
          onLoad={onMapLoad}
        />
      </div>
    </div>
  );
}

export default Map;
