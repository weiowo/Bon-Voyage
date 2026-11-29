import {
  GoogleMap, useLoadScript,
} from '@react-google-maps/api';
import React, {
  useEffect, useState, useContext, useRef, useCallback, Fragment,
} from 'react';
import {
  collection, doc, getDoc, getDocs, query, where, arrayUnion, updateDoc, onSnapshot,
} from 'firebase/firestore';
import { useImmer } from 'use-immer';
import type { Draft } from 'immer';
import { useLocation, Link } from '@/lib/router';
import tw from '@/lib/tw';
import UserContext from '../components/UserContextComponent';
import db from '../utils/firebase-init';
import Map from './Map';
import GreyHeaderComponent from '../components/Headers/GreyHeader';
import ChatRoom, {
  ChatIcon, CloseIcon, ChatRoomTitle, MessagesDisplayArea, MessageBox, NameMessage,
  Name, Message, UserPhoto, EnterArea, MessageInput, EnterMessageButton, UnreadMessage,
} from '../components/ChatRoom/Chatroom';
import ResultsArea, {
  SearchedPlace, RecommendPlaces, RecommendPlace, RecommendPlaceLeftArea,
  RecommendPlaceTitle, SearchedPlaceTitle, RecommendPlcePhoto,
} from '../components/Schedule/SearchBox';
import PlaceContainer, {
  PlaceContainerInputArea, InputBox, DeleteIcon, StyledInput,
  AddNewScheduleButton, AddNewScheduleIcon, PlaceActions, MapLink,
} from '../components/Schedule/PlaceContainer';
import DayContainer, { DayContainerTitle, DayContainerBoxes, DragIcon } from '../components/Schedule/DayContainer';
import DurationDistanceArea, { CarClockIcon, CarClockIconArea } from '../components/Schedule/DurationDistance';
import AiRecommend from '../components/Schedule/AiRecommend';
import { useAiAccess } from '../lib/ai-client';
import googleMapsUrl from '../lib/google-maps-url';
import PLACE_PHOTO from '../constants/place.photo';
import ICONS from '../constants/schedule.page.icon';
import type {
  ChatRoom as ChatRoomData, RouteInfo, Schedule, SchedulePlace, TripDay,
} from '../types';

const ScheduleWrapper = tw.div`
  flex w-full h-[100vh] gap-[0px] pt-[60px]
`;

const LeftContainer = tw.div<{ active?: boolean; show?: boolean }>`
  flex-col items-center w-[45vw] overflow-scroll h-[calc(100vh_-_60px)]
  [box-shadow:0_4px_8px_0_rgba(0,0,0,0.2),0_6px_20px_0_rgba(0,0,0,0.19)] z-[10]
  [&::-webkit-scrollbar-track]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-track]:rounded-[10px] [&::-webkit-scrollbar]:w-[3px]
  [&::-webkit-scrollbar]:hidden [&::-webkit-scrollbar-thumb]:rounded-[10px]
  [&::-webkit-scrollbar-thumb]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-thumb]:hidden max-tablet:w-full
  ${(p) => (p.active ? 'hidden' : 'flex')}
  ${(p) => (p.show ? 'max-tablet:flex' : 'max-tablet:hidden')}
`;

const RightContainer = tw.div`
  w-[55vw] max-tablet:block max-tablet:w-[0vw] max-tablet:h-[0vh]
`;

const AddDayButton = tw.button`
  w-[26px] h-[26px] bg-[#C1C1C1] rounded-[50%] mb-[0px] [border:none] text-white
  font-extrabold text-[16px] flex justify-center items-center cursor-pointer
`;

const ScheduleTitleAndCompleteButtonArea = tw.div`
  w-[40vw] justify-between h-auto flex items-center mt-[20px] gap-[20px] max-tablet:w-full
  max-tablet:pr-[20px] max-tablet:pl-[20px]
`;

const ScheduleTitle = tw.div`
  text-[#226788] font-extrabold text-[17px]
`;

const DateContainer = tw.div`
  flex justify-center items-center w-[40vw] gap-[15px] font-semibold max-tablet:w-full
`;

const CompleteButton = tw.button<{ isEditing?: boolean }>`
  w-[50px] h-[30px] rounded-[10px] [border:solid_#226788_2px] font-semibold cursor-pointer
  [justify-self:right]
  ${(p) => (p.isEditing ? 'bg-[#226788]' : 'bg-white')}
  ${(p) => (p.isEditing ? 'text-white' : 'text-[#226788]')}
  ${(p) => (p.isEditing ? '[animation:hithere_1.1s_ease_3]' : '[animation:none]')}
`;

const AddAndSearchBox = tw.div<{ active?: boolean }>`
  w-[45vw] h-[calc(100vh_-_60px)] relative
  [box-shadow:0_4px_8px_0_rgba(0,0,0,0.2),0_6px_20px_0_rgba(0,0,0,0.19)] z-[10]
  max-tablet:w-full
  ${(p) => (p.active ? 'block' : 'hidden')}
`;

const AddToPlaceButton = tw.button`
  h-[30px] w-[100px] bg-[#63B5DC] rounded-[8px] [border:none] font-semibold text-white
  cursor-pointer
`;

const GoBackIcon = tw.img`
  w-[32px] h-[32px]
`;

const ChooseShowMapOrSchedule = tw.div`
  hidden max-tablet:flex max-tablet:items-center max-tablet:justify-center
  max-tablet:gap-[10px] max-tablet:text-[15px] max-tablet:font-semibold
  max-tablet:text-white max-tablet:w-full max-tablet:h-[50px] max-tablet:[border:none]
  max-tablet:bg-[#226788] max-tablet:pb-[10px] max-tablet:pt-[10px]
  max-tablet:cursor-pointer max-tablet:fixed max-tablet:bottom-[0] max-tablet:z-[50]
`;

const SeperateLine = tw.div`
  h-[90%] w-[1.2px] bg-white
`;

const SchdeuleMapButton = tw.button`
  bg-transparent font-semibold w-full text-white [border:none] cursor-pointer
`;

interface DayDnDState {
  draggedFrom: number | null;
  draggedTo: number | null;
  isDragging: boolean;
  originalOrder: TripDay[];
  updatedOrder: TripDay[];
}

interface PlaceDnDState {
  placeDraggedFrom: number | null;
  placeDraggedTo: number | null;
  placeIsDragging: boolean;
  placeOriginalOrder: SchedulePlace[];
  placeUpdatedOrder: SchedulePlace[];
}

const initialDnDState: DayDnDState = {
  draggedFrom: null,
  draggedTo: null,
  isDragging: false,
  originalOrder: [],
  updatedOrder: [],
};

const placeInitialDnDState: PlaceDnDState = {
  placeDraggedFrom: null,
  placeDraggedTo: null,
  placeIsDragging: false,
  placeOriginalOrder: [],
  placeUpdatedOrder: [],
};

/** Gives each day a local React key; keys are not meaningful in Firestore. */
function withDayKeys(schedule: Schedule): Schedule {
  return {
    ...schedule,
    trip_days: schedule.trip_days.map((day, index) => ({ ...day, key: index })),
  };
}

function SchedulePlan() {
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });
  const mapRef = useRef<google.maps.Map | undefined>(undefined);

  const mapStyle: React.CSSProperties = {
    height: '0vh',
    width: '0vw',
    position: 'absolute',
  };

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const [scheduleData, updateScheduleData] = useImmer<Schedule | undefined>(undefined);
  /** Applies `recipe` only once the schedule has loaded. */
  const updateSchedule = (recipe: (draft: Draft<Schedule>) => void) => {
    updateScheduleData((draft) => {
      if (draft) recipe(draft);
    });
  };
  const [chatBox, updateChatBox] = useImmer<Partial<ChatRoomData>>({});
  const [recommendList, setRecommendList] = useState<google.maps.places.PlaceResult[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [active, setActive] = useState(false);
  const [selected, setSelected] = useState<Partial<google.maps.places.AutocompletePrediction>>({});
  const [clickedDayIndex, setClickedDayIndex] = useState(0);
  const [openChat, setOpenChat] = useState(false);
  const [unreadMessage, setUnreadMessage] = useState(0);
  const [schdeuleDisplay, setScheduleDisplay] = useState(true);
  const [mapDisplay, setMapDisplay] = useState(false);
  const [distance, setDistance] = useImmer<RouteInfo>({});
  const [duration, setDuration] = useImmer<RouteInfo>({});
  const user = useContext(UserContext);
  const [dragAndDrop, setDragAndDrop] = useState(initialDnDState);
  const [placeDragAndDrop, setPlaceDragAndDrop] = useState(placeInitialDnDState);
  const [choosedDayIndex, setChoosedDayIndex] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const { search } = useLocation();
  const existScheduleId = new URLSearchParams(search).get('id');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiAllowed = useAiAccess();

  useEffect(() => {
    if (!existScheduleId) return;
    const scheduleId = existScheduleId;
    async function getCertainSchedule() {
      const docRef = doc(db, 'schedules', scheduleId);
      const docSnap = await getDoc(docRef);
      const snapData = docSnap.data() as Schedule | undefined;
      if (docSnap.exists() && snapData) updateScheduleData(withDayKeys(snapData));
    }
    async function getChatRoom() {
      const chatRoomMessageIdRef = query(collection(db, 'chat_rooms'), where('schedule_id', '==', scheduleId));
      const chatroom = await getDocs(chatRoomMessageIdRef);
      chatroom.forEach((document) => {
        updateChatBox(document.data() as ChatRoomData);
      });
    }
    getCertainSchedule();
    getChatRoom();
  }, [updateScheduleData, existScheduleId, updateChatBox]);

  function addDayInSchedule() {
    updateSchedule((draft) => {
      const nextKey = Math.max(-1, ...draft.trip_days.map((day) => day.key ?? -1)) + 1;
      draft.trip_days.push({ places: [], key: nextKey });
      const originalEndDateToMilliSecond = Date.parse(draft.end_date);
      const MilliSecondsToDate = new Date(originalEndDateToMilliSecond + 86400000)
        .toISOString();
      const addedDateEndDate = MilliSecondsToDate.split('T')[0];
      draft.end_date = addedDateEndDate;
    });
    setIsEditing(true);
  }

  const newPlace: SchedulePlace = {
    place_title: '',
    place_address: '',
    stay_time: 60,
  };

  function addPlaceInDay(dayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[dayIndex]?.places.push(newPlace);
    });
    setIsEditing(true);
  }

  function addRecommendedPlace(place: SchedulePlace) {
    updateSchedule((draft) => {
      draft.trip_days[choosedDayIndex]?.places.push(place);
    });
    setIsEditing(true);
  }

  function deleteCertainDay(targetDeleteDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days = draft.trip_days.filter(
        (item, index) => index !== targetDeleteDayIndex,
      );
    });
    setIsEditing(true);
  }

  function deleteCertainPlace(targetDeleteDayIndex: number, targetDeletePlaceIndex: number) {
    updateSchedule(((draft) => {
      draft.trip_days[targetDeleteDayIndex]
        .places = draft.trip_days[targetDeleteDayIndex].places.filter(
          (item, index) => index !== targetDeletePlaceIndex,
        );
    }));
    setIsEditing(true);
  }

  function updatePlaceTitle(placeTitle: string, dayIndex: number, placeIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[dayIndex].places[placeIndex].place_title = placeTitle;
    });
    setIsEditing(true);
  }
  function updatePlaceAddress(placeAddress: string, dayIndex: number, placeIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[dayIndex].places[placeIndex].place_address = placeAddress;
    });
    setIsEditing(true);
  }
  function updateStayTime(stayTime: string, dayIndex: number, placeIndex: number) {
    if (Number(stayTime) > 1440) {
      updateSchedule((draft) => {
        draft.trip_days[dayIndex].places[placeIndex].stay_time = 1440;
      });
    } else {
      updateSchedule((draft) => {
        draft.trip_days[dayIndex].places[placeIndex].stay_time = stayTime;
      });
    }
    setIsEditing(true);
  }
  function updatePlaceTitleBySearch(placeTitle: string, selectedDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[selectedDayIndex]
        .places[draft.trip_days[clickedDayIndex].places.length - 1].place_title = placeTitle;
    });
    setIsEditing(true);
  }

  function updatePlaceAddressBySearch(placeAddress: string, selectedDayIndex: number) {
    updateSchedule((draft) => {
      draft.trip_days[selectedDayIndex]
        .places[draft.trip_days[choosedDayIndex].places.length - 1].place_address = placeAddress;
    });
    setIsEditing(true);
  }

  async function setCompletedScheduleToDb() {
    if (existScheduleId && scheduleData) {
      const scheduleRef = doc(db, 'schedules', existScheduleId);
      await updateDoc(scheduleRef, { ...scheduleData });
    }
  }

  useEffect(() => {
    if (existScheduleId) {
      const theScheduleBeingEdited = doc(db, 'schedules', existScheduleId);
      return onSnapshot(theScheduleBeingEdited, (querySnapshot) => {
        const snapData = querySnapshot.data() as Schedule | undefined;
        updateScheduleData(snapData && withDayKeys(snapData));
      });
    }
    return undefined;
  }, [existScheduleId, updateScheduleData]);

  const newMessage = {
    user_id: user.uid,
    user_name: user.displayName,
    message: inputMessage,
    sent_time: new Date(),
    photo_url: user.photoURL,
    unread: false,
  };

  async function addNewMessageToFirestoreFirst() {
    if (!chatBox.chat_room_id) return;
    const chatRoomMessageArray = doc(db, 'chat_rooms', chatBox.chat_room_id);
    await updateDoc(chatRoomMessageArray, {
      messages: arrayUnion(newMessage),
    });
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatBox]);

  const handleEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setInputMessage(''); addNewMessageToFirestoreFirst();
    }
  };

  useEffect(() => {
    if (existScheduleId) {
      const chatRoomMessageArray = query(collection(db, 'chat_rooms'), where('schedule_id', '==', existScheduleId));
      return onSnapshot(chatRoomMessageArray, (querySnapshot) => {
        if (openChat === false) {
          querySnapshot.forEach((document) => {
            updateChatBox(document.data() as ChatRoomData);
            setUnreadMessage((prev) => prev + 1);
          });
        } else if (openChat === true) {
          querySnapshot.forEach((document) => {
            updateChatBox(document.data() as ChatRoomData);
            setUnreadMessage(0);
          });
        }
      });
    }
    return undefined;
  }, [existScheduleId, updateChatBox, openChat]);

  const weekday = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  if (!isLoaded) return <div>...</div>;

  const onDragStart = (event: React.DragEvent<HTMLElement>) => {
    const initialPosition = Number(event.currentTarget.dataset.position);
    setDragAndDrop({
      ...dragAndDrop,
      draggedFrom: initialPosition,
      isDragging: true,
      originalOrder: scheduleData?.trip_days ?? [],
    });
  };

  const onDragOver = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    let newList = dragAndDrop.originalOrder;
    const { draggedFrom } = dragAndDrop;
    if (draggedFrom === null) return;
    const draggedTo = Number(event.currentTarget.dataset.position);
    const itemDragged = newList[draggedFrom];
    const remainingItems = newList.filter((item, index) => index !== draggedFrom);
    newList = [
      ...remainingItems.slice(0, draggedTo),
      itemDragged,
      ...remainingItems.slice(draggedTo),
    ];
    if (draggedTo !== dragAndDrop.draggedTo) {
      setDragAndDrop({
        ...dragAndDrop,
        updatedOrder: newList,
        draggedTo,
      });
    }
  };

  const onDrop = () => {
    updateSchedule((draft) => {
      draft.trip_days = dragAndDrop.updatedOrder;
    });
    setDragAndDrop({
      ...dragAndDrop,
      draggedFrom: null,
      draggedTo: null,
      isDragging: false,
    });
  };
  const onDragLeave = () => {
    setDragAndDrop({
      ...dragAndDrop,
      draggedTo: null,
    });
  };

  const onPlaceDragStart = (event: React.DragEvent<HTMLElement>) => {
    const initialPosition = Number(event.currentTarget.dataset.position);
    setPlaceDragAndDrop({
      ...placeDragAndDrop,
      placeDraggedFrom: initialPosition,
      placeIsDragging: true,
      placeOriginalOrder: scheduleData?.trip_days[choosedDayIndex]?.places ?? [],
    });
  };
  const onPlaceDragOver = (event: React.DragEvent<HTMLElement>) => {
    event.preventDefault();
    let placeNewList = placeDragAndDrop.placeOriginalOrder;
    const { placeDraggedFrom } = placeDragAndDrop;
    if (placeDraggedFrom === null) return;
    const placeDraggedTo = Number(event.currentTarget.dataset.position);
    const placeItemDragged = placeNewList[placeDraggedFrom];
    const placeRemainingItems = placeNewList?.filter((item, index) => index !== placeDraggedFrom);
    placeNewList = [
      ...placeRemainingItems.slice(0, placeDraggedTo),
      placeItemDragged,
      ...placeRemainingItems.slice(placeDraggedTo),
    ];

    if (placeDraggedTo !== placeDragAndDrop.placeDraggedTo) {
      setPlaceDragAndDrop({
        ...placeDragAndDrop,
        placeUpdatedOrder: placeNewList,
        placeDraggedTo,
      });
    }
  };

  const onPlaceDrop = () => {
    updateSchedule((draft) => {
      draft.trip_days[choosedDayIndex].places = placeDragAndDrop?.placeUpdatedOrder;
    });
    setPlaceDragAndDrop({
      ...placeDragAndDrop,
      placeDraggedFrom: null,
      placeDraggedTo: null,
      placeIsDragging: false,
    });
  };

  const onPlaceDragLeave = () => {
    setPlaceDragAndDrop({
      ...placeDragAndDrop,
      placeDraggedTo: null,
    });
  };

  return (
    <>
      <GreyHeaderComponent />
      <ScheduleWrapper>
        <AddAndSearchBox active={active}>
          <ResultsArea>
            <SearchedPlace>
              <SearchedPlaceTitle>
                {selected.structured_formatting ? selected.structured_formatting.main_text : ''}
              </SearchedPlaceTitle>
              <AddToPlaceButton
                onClick={() => {
                  if (!selected.structured_formatting) return;
                  updatePlaceTitleBySearch(
                    selected.structured_formatting.main_text,
                    clickedDayIndex,
                  );
                  updatePlaceAddressBySearch(
                    selected.structured_formatting.secondary_text,
                    clickedDayIndex,
                  ); setActive(false); setScheduleDisplay(true);
                }}
              >
                加入行程
              </AddToPlaceButton>
            </SearchedPlace>
            <RecommendPlaces>
              周邊推薦景點：
              {recommendList?.map((place, index) => (
                <RecommendPlace
                  key={place?.name}
                >
                  <RecommendPlaceLeftArea>
                    <RecommendPlaceTitle>
                      {place?.name}
                    </RecommendPlaceTitle>
                    <AddToPlaceButton onClick={() => { updatePlaceTitleBySearch(place?.name ?? '', clickedDayIndex); updatePlaceAddressBySearch(place?.vicinity ?? '', clickedDayIndex); setActive(false); setScheduleDisplay(true); }} type="button">加入行程</AddToPlaceButton>
                  </RecommendPlaceLeftArea>
                  <RecommendPlcePhoto alt="place" src={place?.photos?.[0]?.getUrl?.() ?? PLACE_PHOTO[index % 5]} />
                </RecommendPlace>
              ))}
            </RecommendPlaces>
          </ResultsArea>
        </AddAndSearchBox>
        <LeftContainer active={active} show={schdeuleDisplay}>
          <ScheduleTitleAndCompleteButtonArea>
            <Link to="/my-schedules">
              <GoBackIcon src={ICONS?.GO_BACK_ICON} />
            </Link>
            <ScheduleTitle>
              行程：
              {scheduleData ? scheduleData.title : ''}
            </ScheduleTitle>
            <Link to="/my-schedules">
              <CompleteButton isEditing={isEditing} onClick={() => setCompletedScheduleToDb()} type="button">儲存</CompleteButton>
            </Link>
          </ScheduleTitleAndCompleteButtonArea>
          <DateContainer>
            { scheduleData?.trip_days
              ? (
                <p>
                  {new Date(Date.parse(scheduleData?.embark_date)
               + (0 * 86400000))?.toISOString()?.split('T')?.[0]}
                  { scheduleData?.trip_days.length > 1 ? `～${new Date(Date.parse(scheduleData?.embark_date)
               + ((scheduleData.trip_days.length - 1) * 86400000))?.toISOString()?.split('T')?.[0]}` : ''}
                </p>
              )
              : ''}
            <AddDayButton type="button" onClick={() => addDayInSchedule()}>＋</AddDayButton>
          </DateContainer>
          <DayContainer>
            {scheduleData ? scheduleData?.trip_days
              ?.map((dayItem, dayIndex) => (
                <DayContainerTitle
                  active={dayIndex === choosedDayIndex}
                  onClick={() => { setChoosedDayIndex(dayIndex); }}
                  key={dayItem.key}
                  data-position={dayIndex}
                  draggable
                  onDragStart={onDragStart}
                  onDragOver={onDragOver}
                  onDrop={onDrop}
                  onDragLeave={onDragLeave}
                  className={dragAndDrop && dragAndDrop.draggedTo === Number(dayIndex) ? 'dropArea' : ''}
                >
                  <DragIcon src={dayIndex === choosedDayIndex ? ICONS?.WHITE_DRAG_ICON : ICONS?.DRAG_ICON} style={{ width: '15px', height: '15px', marginRight: '3px' }} />
                  {new Date(Date.parse(scheduleData?.embark_date) + (dayIndex * 86400000))?.toISOString()?.split('T')?.[0]?.split('-')?.[1]}
                  /
                  {new Date(Date.parse(scheduleData?.embark_date) + (dayIndex * 86400000))?.toISOString()?.split('T')?.[0]?.split('-')?.[2]}
                  <br />
                  {weekday[(new Date(scheduleData?.embark_date).getDay() + dayIndex) % 7]}
                  <DeleteIcon style={{ width: '18px', height: '18px', marginLeft: '5px' }} src={dayIndex === choosedDayIndex ? ICONS?.WHITE_BIN_ICON : ICONS?.GREY_BIN_ICON} onClick={() => deleteCertainDay(dayIndex)} />
                </DayContainerTitle>
              ))
              : ''}
          </DayContainer>
          {scheduleData ? scheduleData?.trip_days[choosedDayIndex]?.places
            ?.map((placeItem, placeIndex) => (
              <Fragment key={`${placeItem?.place_address}`}>
                {(placeIndex !== 0
                  ? (
                    <DurationDistanceArea>
                      <CarClockIconArea>
                        <CarClockIcon src={ICONS?.CAR_ICON} />
                        {distance?.[choosedDayIndex]?.[placeIndex - 1] ?? ''}
                      </CarClockIconArea>
                      <CarClockIconArea>
                        <CarClockIcon src={ICONS?.CLOCK_ICON} />
                        {duration?.[choosedDayIndex]?.[placeIndex - 1] ?? ''}
                      </CarClockIconArea>
                    </DurationDistanceArea>
                  )
                  : '')}
                <PlaceContainer
                  data-position={placeIndex}
                  draggable
                  onDragStart={onPlaceDragStart}
                  onDragOver={onPlaceDragOver}
                  onDrop={onPlaceDrop}
                  onDragLeave={onPlaceDragLeave}
                >
                  <DragIcon src={ICONS?.DRAG_ICON} />
                  <PlaceContainerInputArea>
                    <InputBox style={{ width: '50px' }}>
                      <StyledInput
                        style={{ width: '40px' }}
                        value={placeItem?.stay_time}
                        onChange={(e) => {
                          updateStayTime(e.target.value, choosedDayIndex, placeIndex);
                        }}
                      />
                      <div style={{ fontSize: '14px' }}>分</div>
                    </InputBox>
                    <InputBox>
                      <StyledInput
                        value={placeItem?.place_title}
                        onChange={(e) => {
                          updatePlaceTitle(e.target.value, choosedDayIndex, placeIndex);
                        }}
                      />
                    </InputBox>
                    <InputBox>
                      <StyledInput
                        value={placeItem?.place_address}
                        onChange={(e) => {
                          updatePlaceAddress(e.target.value, choosedDayIndex, placeIndex);
                        }}
                      />
                    </InputBox>
                  </PlaceContainerInputArea>
                  <PlaceActions>
                    {googleMapsUrl(placeItem) && (
                      <MapLink
                        href={googleMapsUrl(placeItem)}
                        target="_blank"
                        rel="noopener noreferrer"
                        draggable={false}
                        title="在 Google Maps 開啟"
                        aria-label={`在 Google Maps 開啟 ${placeItem.place_title}`}
                      >
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                          <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                        </svg>
                      </MapLink>
                    )}
                    <DeleteIcon
                      src={ICONS?.BLUE_BIN_ICON}
                      onClick={() => deleteCertainPlace(choosedDayIndex, placeIndex)}
                    />
                  </PlaceActions>
                </PlaceContainer>
              </Fragment>
            ))
            : ''}
          <DayContainerBoxes />
          {aiAllowed && scheduleData && (
            <AiRecommend
              map={() => mapRef.current}
              scheduleData={scheduleData}
              dayIndex={choosedDayIndex}
              onAdd={(place) => addRecommendedPlace(place)}
            />
          )}
          <AddNewScheduleButton type="button" onClick={() => { setActive(true); setScheduleDisplay(false); addPlaceInDay(choosedDayIndex); setClickedDayIndex(choosedDayIndex); }}>
            新增景點
            <AddNewScheduleIcon alt="add-new-schedule" src={ICONS?.PLUS_ICON} />
          </AddNewScheduleButton>
        </LeftContainer>
        <ChooseShowMapOrSchedule>
          <SchdeuleMapButton type="button" onClick={() => { setScheduleDisplay(true); setActive(false); setMapDisplay(false); }}>顯示行程</SchdeuleMapButton>
          <SeperateLine />
          <SchdeuleMapButton type="button" onClick={() => { setScheduleDisplay(false); setMapDisplay(true); }}>顯示地圖</SchdeuleMapButton>
        </ChooseShowMapOrSchedule>
        <RightContainer>
          <Map
            setRecommendList={setRecommendList}
            setSelected={setSelected}
            active={active}
            scheduleData={scheduleData}
            setDistance={setDistance}
            setDuration={setDuration}
            mapDisplay={mapDisplay}
            onClickClose={() => {
              setScheduleDisplay(true);
              setActive(false);
            }}
          />
        </RightContainer>
        <ChatRoom openChat={openChat}>
          <ChatRoomTitle>
            聊天室
            <CloseIcon src={ICONS?.CLOSE_CHAT_ICON} onClick={() => setOpenChat(false)} />
          </ChatRoomTitle>
          <MessagesDisplayArea>
            {chatBox ? chatBox?.messages?.map((item) => (
              <MessageBox key={item?.message} ref={messagesEndRef}>
                <UserPhoto src={item?.photo_url} />
                <NameMessage>
                  <Name>
                    {item?.user_name}
                  </Name>
                  <Message>{item?.message}</Message>
                </NameMessage>
              </MessageBox>
            )) : ''}
          </MessagesDisplayArea>
          <EnterArea>
            <MessageInput
              onKeyPress={handleEnter}
              value={inputMessage}
              onChange={(e) => {
                setInputMessage(e.target.value);
              }}
            />
            <EnterMessageButton onClick={() => { setInputMessage(''); addNewMessageToFirestoreFirst(); }}>
              send
            </EnterMessageButton>
          </EnterArea>
        </ChatRoom>
        <div>
          {unreadMessage > 1 && openChat === false
            ? (
              <UnreadMessage
                active={unreadMessage > 1 && openChat === false}
              >
                {unreadMessage - 1 }
              </UnreadMessage>
            )
            : ''}
          <ChatIcon
            active={unreadMessage > 1 && openChat === false}
            src={ICONS?.SPEAK_ICON}
            openChat={openChat}
            onClick={() => setOpenChat(true)}
          />
        </div>
      </ScheduleWrapper>
      <GoogleMap
        id="map"
        zoom={10}
        onLoad={onMapLoad}
        mapContainerStyle={mapStyle}
      />
    </>
  );
}

export default SchedulePlan;
