import React, {
  useCallback, useEffect, useMemo, useRef, useState, useContext,
} from 'react';
import { useLocation } from '@/lib/router';
import { GoogleMap, useLoadScript, type LoadScriptProps } from '@react-google-maps/api';
import {
  doc, getDoc, updateDoc, arrayRemove, arrayUnion, setDoc,
} from 'firebase/firestore';
import { useImmer } from 'use-immer';
import produce from 'immer';
import tw from '@/lib/tw';
import { useI18n } from '@/lib/i18n';
import { loadPlaceDetails, type PlaceDetails } from '@/lib/place-details';
import { useSignIn } from '@/components/Auth/SignInProvider';
import db from '../utils/firebase-init';
import { loadDocs } from '../lib/account-data';
import BlackHeaderComponent from '../components/Headers/BlackHeader';
import UserContext from '../components/UserContextComponent';
import Footer from '../components/Footer';
import RemindWrapper, {
  ClickAndAdd, RemindIcon, RemindText, SuitcaseIcon, RemindRightPart, StyledBlackLink,
} from '../components/Reminder/CreateTrip';
import Loading from '../components/Loading';
import Modal from '../components/Modal/Modal';
import CloseModalButton from '../components/Modal/CloseButton';
import RestaurantBox, {
  RestaurantPhoto, RestaurantBoxRightContent, RestaurantTitle,
  RestaurantDescription, RestaurantSeeMoreButton,
} from '../components/Cards/Restaurant';
import AttractionBox, {
  AttractionPhotoContainer, AttractionPhoto, AttractionTitle,
  AttractionDescription, AttractionSeeMoreButton,
} from '../components/Cards/Attraction';
import SchedulesWrapper, {
  ConfirmDayButton, CurrentSchedulesTitle, ScheduleBoxWrapper, ScheduleBox, ScheduleTitle,
} from '../components/Modal/ScheduleChoice';
import LeftButton from '../components/Modal/GoBackButton';
import PLACE_PHOTO from '../constants/place.photo';
import REMINDER_ICONS from '../constants/reminder.icon';
import type { NearbyPlaces, Schedule, SchedulePlace } from '../types';
import PlaceDetailModal from '../components/Modal/PlaceDetailModal';
import PlaceRating from '../components/Places/PlaceRating';
import { rankPlaces, splitFoodFromAttractions } from '../lib/place-ranking';

const Banner = tw.div`
  w-full h-[300px] bg-holo-wash max-tablet:h-[220px]
`;

const CityTitle = tw.div`
  w-full h-auto z-[10] text-[35px] font-display font-bold text-foreground absolute top-[130px]
  max-laptop:top-[100px] max-laptop:text-[30px] max-tablet:top-[70px]
  max-tablet:text-[30px] max-mobile:top-[60px] max-mobile:text-[20px]
  max-mobile-xs:top-[50px] max-mobile-xs:text-[20px]
`;

const ContentArea = tw.div`
  w-full h-[400px] flex flex-col
`;

const AttractionAreaTitle = tw.div`
  w-full h-auto text-[26px] flex justify-center mt-[50px] font-semibold
`;

const AttractionWrapper = tw.div`
  flex w-full h-auto flex-wrap justify-center mt-[0px] max-laptop:gap-[20px]
  max-tablet-lg:gap-[10px] max-tablet:gap-[10px] max-mobile:gap-[10px]
`;

const RestaurantAreaTitle = tw.div`
  w-full h-auto text-[26px] flex justify-center mt-[50px] font-semibold
`;

const RestaurantWrapper = tw.div`
  flex w-full h-auto flex-wrap justify-center mt-[0px] gap-[30px] max-tablet:gap-[10px]
  max-mobile:gap-[10px]
`;

const libraries: LoadScriptProps['libraries'] = ['places'];

const mapContainerStyle = {
  height: '0vh',
  width: '0vw',
};
const options = {
  disableDefaultUI: true,
  zoomControl: true,
};
const center = {
  lat: 43.6532,
  lng: -79.3832,
};

function City() {
  const { search } = useLocation();
  const user = useContext(UserContext);
  const { openSignIn } = useSignIn();
  const { locale } = useI18n();
  const [rawNearby, setNearbyData] = useState<NearbyPlaces>();
  const nearbyData = useMemo(() => rawNearby && splitFoodFromAttractions(rawNearby), [rawNearby]);
  const [cityPageScheduleData, setCityPageScheduleData] = useImmer<Schedule[]>([]);
  const [clickedScheduleIndex, setClickedScheduleIndex] = useState<number>();
  const [clickedScheduleId, setClickedScheduleId] = useState<string>();
  const [dayIndex, setDayIndex] = useState<number>();
  const [modalIsActive, setModalIsActive] = useState(false);
  const [chooseScheduleModalIsActive, setChooseScheduleModalIsActive] = useState(false);
  const [chooseDayModalIsActive, setChooseDayModalIsActive] = useState(false);
  const [modalDetail, setModalDetail] = useState<PlaceDetails>();
  const [liked, setLiked] = useState(false);
  const [clickedPlaceUrl, setClickedPlaceUrl] = useState('');
  const [clickedPlaceName, setClickedPlaceName] = useState('');
  const [clickedPlaceAddress, setClickedPlaceAddress] = useState('');
  const lat = Number(new URLSearchParams(search).get('lat'));
  const lng = Number(new URLSearchParams(search).get('lng'));
  const cityFromUrl = new URLSearchParams(search).get('city');
  const optionFromUrl = new URLSearchParams(search).get('option');

  function handleModalClose() {
    setModalIsActive(false);
  }

  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries,
  });

  const mapRef = useRef<google.maps.Map | undefined>(undefined);
  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const searchNearby = useCallback(() => {
    if (!isLoaded) return;
    let requests: google.maps.places.PlaceSearchRequest[] = [];

    if (optionFromUrl === 'all') {
      requests = [{
        location: { lat, lng },
        radius: 2000,
        type: 'lodging',
      },
      {
        location: { lat, lng },
        radius: 2000,
        type: 'restaurant',
      },
      {
        location: { lat, lng },
        radius: 2000,
        type: 'tourist_attraction',
      }];
    } else {
      requests = [{
        location: { lat, lng },
        radius: 2000,
        type: optionFromUrl ?? undefined,
      }];
    }

    if (!mapRef.current) return;

    const service = new google.maps.places.PlacesService(mapRef.current);
    requests.forEach((request) => {
      service.nearbySearch(request, (results, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK) {
          setNearbyData((preData) => ({ ...preData, [request.type ?? '']: rankPlaces(results ?? []) }));
        }
      });
    });
  }, [lat, lng, optionFromUrl, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    setTimeout(() => {
      searchNearby();
    }, 1000);
  }, [searchNearby, isLoaded]);

  useEffect(() => {
    // Load all of the user's schedules, then replace the list in one go: appending
    // per document duplicated entries whenever the effect ran more than once.
    let cancelled = false;
    async function getUserArrayList() {
      if (!user.uid) { return; }
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      const ids: string[] = docSnap.data()?.owned_schedule_ids ?? [];
      const schedules = (await loadDocs<Schedule>('schedules', ids))
        .filter((schedule) => schedule.deleted === false);
      if (!cancelled) setCityPageScheduleData(schedules);
    }
    getUserArrayList();
    return () => { cancelled = true; };
  }, [setCityPageScheduleData, user.uid]);

  function ComfirmedAdded() {
    if (clickedScheduleIndex === undefined || dayIndex === undefined || !clickedScheduleId) return;
    const scheduleId = clickedScheduleId;
    const scheduleIndex = clickedScheduleIndex;
    const newPlace: SchedulePlace = {
      place_title: modalDetail?.name ?? '',
      place_address: modalDetail?.formatted_address ?? '',
      stay_time: 60,
    };
    const newScheduleData = produce(cityPageScheduleData, (draft) => {
      draft[clickedScheduleIndex].trip_days[dayIndex].places.push(newPlace);
    });
    setCityPageScheduleData(newScheduleData);
    async function passAddedDataToFirestore() {
      const scheduleRef = doc(db, 'schedules', scheduleId);
      await updateDoc(scheduleRef, { ...newScheduleData[scheduleIndex] });
    }
    passAddedDataToFirestore();
  }

  function handleUserOrNot() {
    if (!user.uid) {
      openSignIn();
    } else {
      setModalIsActive(false); setChooseScheduleModalIsActive(true);
    }
  }

  async function checkLikeOrNot(placeId: string) {
    if (!user.uid) return;
    const userArticlesArray = doc(db, 'users', user.uid);
    const docSnap = await getDoc(userArticlesArray);
    if (docSnap?.data()?.loved_attraction_ids?.includes(placeId)) {
      setLiked(true);
    } else {
      setLiked(false);
    }
  }

  function ShowDetailNCheckLikedOrNot(clickedPlaceId: string) {
    if (user.uid) {
      checkLikeOrNot(clickedPlaceId);
    } else {
      setLiked(false);
    }
    setModalDetail(undefined);
    setModalIsActive(true);
    if (!mapRef.current) return;
    // The card's own photo is reused when the details come from our cache.
    const card = Object.values(nearbyData ?? {}).flat().find((p) => p?.place_id === clickedPlaceId);
    const cardPhoto = card?.photos?.[0]?.getUrl({ maxWidth: 900 });
    loadPlaceDetails(mapRef.current, clickedPlaceId, locale, cardPhoto)
      .then((details) => { if (details) setModalDetail(details); });
  }

  // 按下星星時更改狀態與user資料

  async function handleFavorite(placeId?: string) {
    if (!placeId) return;
    if (!user.uid) {
      openSignIn();
    } else {
      const userArticlesArray = doc(db, 'users', user.uid);
      if (liked) {
        setLiked(false);
        await updateDoc(userArticlesArray, {
          loved_attraction_ids: arrayRemove(placeId),
        });
      } else if (!liked) {
        setLiked(true);
        await updateDoc(userArticlesArray, {
          loved_attraction_ids: arrayUnion(placeId),
        });
        const createAttraction = doc(db, 'attractions', placeId);
        await setDoc(createAttraction, ({
          place_id: placeId,
          place_title: clickedPlaceName,
          place_address: clickedPlaceAddress,
          place_url: clickedPlaceUrl,
        }));
      }
    }
  }

  if (!isLoaded) return null;

  return (
    <>
      <BlackHeaderComponent />
      <PlaceDetailModal
        active={modalIsActive}
        place={modalDetail}
        liked={liked}
        onAddToSchedule={() => handleUserOrNot()}
        onToggleFavorite={(placeId) => handleFavorite(placeId)}
        onClose={() => handleModalClose()}
      />
      <Modal
        active={chooseScheduleModalIsActive}
        flexDirection="column"
      >
        <LeftButton
          type="button"
          onClick={() => {
            setModalIsActive(true);
            setChooseScheduleModalIsActive(false);
          }}
        />
        <SchedulesWrapper>
          <CurrentSchedulesTitle>您的現有行程</CurrentSchedulesTitle>
          <ScheduleBoxWrapper>
            {cityPageScheduleData.length === 0 ? (
              <RemindWrapper style={{ width: '100%', justifyContent: 'center' }}>
                <RemindIcon src={REMINDER_ICONS?.CAR_ICON} />
                <RemindRightPart style={{ width: 'auto' }}>
                  <RemindText>
                    還沒有行程捏～
                    <br />
                    是時候創建行程囉！
                  </RemindText>
                  <StyledBlackLink to="/choose-date">
                    <ClickAndAdd>點我創建</ClickAndAdd>
                  </StyledBlackLink>
                  <SuitcaseIcon src={REMINDER_ICONS?.SUITCASE_ICON} />
                </RemindRightPart>
              </RemindWrapper>
            ) : cityPageScheduleData.map((item, index) => (
              <ScheduleBox
                key={item?.schedule_id}
                onClick={() => {
                  setClickedScheduleId(item?.schedule_id);
                  setClickedScheduleIndex(index);
                  setChooseDayModalIsActive(true); setChooseScheduleModalIsActive(false);
                }}
                id={item?.schedule_id}
              >
                <ScheduleTitle
                  key={item?.title}
                >
                  {item?.title}
                </ScheduleTitle>
              </ScheduleBox>
            ))}
          </ScheduleBoxWrapper>
        </SchedulesWrapper>
        <CloseModalButton
          type="button"
          onClick={() => setChooseScheduleModalIsActive(false)}
        >
          X
        </CloseModalButton>
      </Modal>
      <Modal
        active={chooseDayModalIsActive}
        flexDirection="column"
      >
        <LeftButton
          type="button"
          onClick={() => {
            setChooseDayModalIsActive(false);
            setChooseScheduleModalIsActive(true);
          }}
        />
        <SchedulesWrapper>
          <CurrentSchedulesTitle>請選擇天數</CurrentSchedulesTitle>
          <ScheduleBoxWrapper>
            {cityPageScheduleData
              ? cityPageScheduleData[clickedScheduleIndex ?? -1]?.trip_days.map((item, index) => (
                <ScheduleBox
                  // Trip days have no id; their position is their identity.
                  // eslint-disable-next-line react/no-array-index-key
                  key={index}
                  clicked={dayIndex === index}
                  onClick={() => {
                    setDayIndex(index);
                  }}
                  style={{ display: 'flex' }}
                >
                  <ScheduleTitle>
                    第
                    {index + 1}
                    天
                  </ScheduleTitle>
                </ScheduleBox>
              )) : ''}
          </ScheduleBoxWrapper>
          <ConfirmDayButton type="button" onClick={() => { ComfirmedAdded(); setChooseDayModalIsActive(false); }}>完成選擇</ConfirmDayButton>
        </SchedulesWrapper>
        <CloseModalButton
          type="button"
          onClick={() => setChooseDayModalIsActive(false)}
        >
          X
        </CloseModalButton>
      </Modal>
      <Banner />
      <CityTitle>
        哈囉，
        {cityFromUrl}
        !
      </CityTitle>
      <GoogleMap
        id="map"
        mapContainerStyle={mapContainerStyle}
        zoom={8}
        center={center}
        options={options}
        onLoad={onMapLoad}
      />
      {nearbyData
        ? (
          <ContentArea>
            <AttractionAreaTitle>
              {nearbyData.tourist_attraction ? `${cityFromUrl}必去景點推薦` : ''}
            </AttractionAreaTitle>
            <AttractionWrapper>
              {nearbyData.tourist_attraction
                ? nearbyData.tourist_attraction.map((item, index) => (
                  <AttractionBox
                    key={item?.place_id}
                    id={item?.place_id}
                    onClick={(e) => {
                      ShowDetailNCheckLikedOrNot((e.target as HTMLElement).id);
                      setClickedPlaceUrl(item?.photos?.[0]?.getUrl?.() ?? '');
                      setClickedPlaceName(item?.name ?? '');
                      setClickedPlaceAddress(item?.vicinity ?? '');
                    }}
                  >
                    <AttractionPhotoContainer
                      id={item.place_id}
                    >
                      <AttractionPhoto
                        id={item.place_id}
                        alt="attraction-photo"
                        loading="lazy"
                        src={item.photos?.[0]?.getUrl?.() ? item.photos?.[0]?.getUrl?.()
                          : PLACE_PHOTO[index % 5]}
                      />
                    </AttractionPhotoContainer>
                    <AttractionTitle
                      id={item.place_id}
                    >
                      {item.name}
                    </AttractionTitle>
                    <AttractionDescription
                      id={item.place_id}
                    >
                      <PlaceRating rating={item.rating} reviews={item.user_ratings_total} />
                    </AttractionDescription>
                    <AttractionSeeMoreButton
                      id={item.place_id}
                    >
                      瞭解更多
                    </AttractionSeeMoreButton>
                  </AttractionBox>
                )) : ''}
            </AttractionWrapper>
            <RestaurantAreaTitle>
              {nearbyData.restaurant ? `${cityFromUrl}必吃餐廳推薦` : ''}
            </RestaurantAreaTitle>
            <RestaurantWrapper>
              {nearbyData.restaurant ? nearbyData.restaurant.map((item, index) => (
                <RestaurantBox
                  key={item?.place_id}
                  onClick={(e) => {
                    ShowDetailNCheckLikedOrNot((e.target as HTMLElement).id);
                    setClickedPlaceUrl(item?.photos?.[0]?.getUrl?.() ?? '');
                    setClickedPlaceName(item?.name ?? '');
                    setClickedPlaceAddress(item?.vicinity ?? '');
                  }}
                  id={item.place_id}
                >
                  <RestaurantPhoto
                    id={item.place_id}
                    alt="attraction-photo"
                    loading="lazy"
                    src={item.photos?.[0]?.getUrl?.() ? item.photos?.[0]?.getUrl?.()
                      : PLACE_PHOTO[index % 5]}
                  />
                  <RestaurantBoxRightContent>
                    <RestaurantTitle
                      id={item.place_id}
                    >
                      {item.name}
                    </RestaurantTitle>
                    <RestaurantDescription
                      id={item.place_id}
                    >
                      <PlaceRating rating={item.rating} reviews={item.user_ratings_total} />
                    </RestaurantDescription>
                    <RestaurantSeeMoreButton
                      id={item.place_id}
                    >
                      瞭解更多

                    </RestaurantSeeMoreButton>
                  </RestaurantBoxRightContent>
                </RestaurantBox>
              )) : ''}
            </RestaurantWrapper>
            <AttractionAreaTitle>
              {nearbyData.lodging ? `${cityFromUrl} 熱門飯店推薦` : ''}
            </AttractionAreaTitle>
            <AttractionWrapper>
              {nearbyData.lodging ? nearbyData?.lodging.map((item, index) => (
                <AttractionBox
                  key={item?.place_id}
                  onClick={(e) => {
                    ShowDetailNCheckLikedOrNot((e.target as HTMLElement).id);
                    setClickedPlaceUrl(item?.photos?.[0]?.getUrl?.() ?? '');
                    setClickedPlaceName(item?.name ?? '');
                    setClickedPlaceAddress(item?.vicinity ?? '');
                  }}
                  id={item.place_id}
                >
                  <AttractionPhotoContainer>
                    <AttractionPhoto
                      id={item.place_id}
                      alt="attraction-photo"
                      loading="lazy"
                      src={item.photos?.[0]?.getUrl?.() ? item.photos?.[0]?.getUrl?.()
                        : PLACE_PHOTO[index % 5]}
                    />
                  </AttractionPhotoContainer>
                  <AttractionTitle
                    id={item.place_id}
                  >
                    {item.name}
                  </AttractionTitle>
                  <AttractionDescription
                    id={item.place_id}
                  >
                    <PlaceRating rating={item.rating} reviews={item.user_ratings_total} />
                  </AttractionDescription>
                  <AttractionSeeMoreButton
                    id={item.place_id}
                  >
                    瞭解更多
                  </AttractionSeeMoreButton>
                </AttractionBox>
              )) : ''}
            </AttractionWrapper>
            <Footer />
          </ContentArea>
        )
        : (
          <Loading />
        )}
    </>
  );
}

export default City;
