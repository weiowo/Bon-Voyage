import React, {
  useCallback, useContext, useEffect, useRef, useState,
} from 'react';
import {
  arrayRemove, arrayUnion, doc, getDoc, updateDoc,
} from 'firebase/firestore';
import { GoogleMap, useLoadScript, type LoadScriptProps } from '@react-google-maps/api';
import { Heart, Loader2 } from 'lucide-react';
import { Link } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { buttonVariants } from '@/components/ui/button';
import AccountLayout from '../components/Account/AccountLayout';
import EmptyState from '../components/Account/EmptyState';
import PageTabs from '../components/Account/PageTabs';
import StoryCard from '../components/Account/StoryCard';
import PlaceDetailModal from '../components/Modal/PlaceDetailModal';
import AddToScheduleDialog from '../components/Account/AddToScheduleDialog';
import UserContext from '../components/UserContextComponent';
import ARTICLE_COVER from '../constants/article.cover';
import db from '../utils/firebase-init';
import { loadDocs, pickCover } from '../lib/account-data';
import type { Article, Attraction, UserProfile } from '../types';

type Tab = 'articles' | 'places';

const libraries: LoadScriptProps['libraries'] = ['places'];
const hiddenMapStyle = { height: '0px', width: '0px' };

function MyFavorites() {
  const { t } = useI18n();
  const user = useContext(UserContext);
  const [articles, setArticles] = useState<Article[]>();
  const [places, setPlaces] = useState<Attraction[]>();
  const [tab, setTab] = useState<Tab>('articles');
  const [detail, setDetail] = useState<google.maps.places.PlaceResult>();
  const [detailOpen, setDetailOpen] = useState(false);
  const [liked, setLiked] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries,
  });
  const mapRef = useRef<google.maps.Map | undefined>(undefined);
  const onMapLoad = useCallback((map: google.maps.Map) => { mapRef.current = map; }, []);

  useEffect(() => {
    if (!user.uid) return undefined;
    let cancelled = false;
    (async () => {
      const profile = (await getDoc(doc(db, 'users', user.uid!))).data() as UserProfile | undefined;
      const [lovedArticles, lovedPlaces] = await Promise.all([
        loadDocs<Article>('articles', profile?.loved_article_ids),
        loadDocs<Attraction>('attractions', profile?.loved_attraction_ids),
      ]);
      if (!cancelled) { setArticles(lovedArticles); setPlaces(lovedPlaces); }
    })();
    return () => { cancelled = true; };
  }, [user.uid]);

  function openPlace(place: Attraction) {
    setLiked(true);
    setDetail({
      name: place.place_title,
      formatted_address: place.place_address,
      place_id: place.place_id,
    });
    setDetailOpen(true);
    if (!mapRef.current) return;
    new google.maps.places.PlacesService(mapRef.current).getDetails(
      { placeId: place.place_id },
      (result, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK && result) setDetail(result);
      },
    );
  }

  async function toggleFavorite(placeId?: string) {
    if (!placeId || !user.uid) return;
    const userRef = doc(db, 'users', user.uid);
    if (liked) {
      setLiked(false);
      setPlaces((list) => list?.filter((p) => p.place_id !== placeId));
      await updateDoc(userRef, { loved_attraction_ids: arrayRemove(placeId) });
    } else {
      setLiked(true);
      await updateDoc(userRef, { loved_attraction_ids: arrayUnion(placeId) });
    }
  }

  const loading = articles === undefined || places === undefined;
  const exploreButton = (
    <Link to="/" className={cn(buttonVariants({ variant: 'holo' }), '[text-decoration:none]')}>
      {t('favorites.explore')}
    </Link>
  );

  return (
    <AccountLayout title={t('favorites.title')} description={t('favorites.description')}>
      {isLoaded && <GoogleMap mapContainerStyle={hiddenMapStyle} onLoad={onMapLoad} />}
      <PageTabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'articles', label: t('favorites.articles'), count: articles?.length },
          { value: 'places', label: t('favorites.places'), count: places?.length },
        ]}
      />
      {loading && (
        <p className="flex items-center gap-[8px] text-muted-foreground">
          <Loader2 className="size-[16px] animate-spin" />
          {t('common.loading')}
        </p>
      )}
      {!loading && (tab === 'articles' ? articles : places)?.length === 0 && (
        <EmptyState icon={Heart} title={t('favorites.empty')} body={t('favorites.emptyBody')} action={exploreButton} />
      )}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[18px]">
        {tab === 'articles' && articles?.map((article) => (
          <StoryCard
            key={article.article_id}
            to={`/article?art_id=${article.article_id}&sch_id=${article.schedule_id}`}
            image={article.cover_img || pickCover(article.article_id, ARTICLE_COVER)}
            title={article.article_title}
            subtitle={article.summary || undefined}
          />
        ))}
        {tab === 'places' && places?.map((place) => (
          <StoryCard
            key={place.place_id}
            onClick={() => openPlace(place)}
            image={place.place_url || pickCover(place.place_id, ARTICLE_COVER)}
            title={place.place_title}
            subtitle={place.place_address}
          />
        ))}
      </div>

      <PlaceDetailModal
        active={detailOpen}
        place={detail}
        liked={liked}
        onAddToSchedule={() => { setDetailOpen(false); setAddOpen(true); }}
        onToggleFavorite={(placeId) => toggleFavorite(placeId)}
        onClose={() => setDetailOpen(false)}
      />
      {detail && <AddToScheduleDialog place={detail} open={addOpen} onOpenChange={setAddOpen} />}
    </AccountLayout>
  );
}

export default MyFavorites;
