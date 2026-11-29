import React, { useEffect, useState, useContext } from 'react';
import { useNavigate, Link } from '@/lib/router';
import {
  collection, doc,
  setDoc, arrayUnion, updateDoc,
} from 'firebase/firestore';
import Swal from 'sweetalert2';
import DatePicker from 'react-datepicker';
import { useLoadScript } from '@react-google-maps/api';
import tw from '@/lib/tw';
import db from '../utils/firebase-init';
import UserContext from '../components/UserContextComponent';
import Loading from '../components/Loading';
import { findPlace, postAi, useAiAccess } from '../lib/ai-client';
import {
  MAX_AI_TRIP_DAYS, TRIP_PACES, TRIP_PREFERENCES, type Itinerary,
} from '../lib/ai-schemas';
import type { SchedulePlace, TripDay } from '../types';
import 'react-datepicker/dist/react-datepicker.css';

const CloseModalButton = tw.button`
  flex items-center justify-center h-[25px] w-[25px] absolute right-[20px] top-[20px]
  text-center [border:none] rounded-[50%] bg-black text-white cursor-pointer
  max-mobile-xs:right-[15px] max-mobile-xs:top-[15px]
`;

const ModelBox = tw.div`
  w-[700px] min-h-[500px] py-[40px] bg-white relative z-[10] rounded-[20px] items-center flex
  flex-col justify-center gap-[20px] max-tablet:w-[300px] max-tablet:min-h-[350px]
  max-h-[95vh] overflow-y-auto
`;

const ModeTabs = tw.div`
  flex gap-[8px] rounded-[20px] bg-[#EAF0F6] p-[4px]
`;

const ModeTab = tw.button<{ active?: boolean }>`
  px-[14px] h-[30px] rounded-[16px] [border:none] text-[14px] font-semibold cursor-pointer
  ${(p) => (p.active ? 'bg-[#296D98] text-white' : 'bg-transparent text-[#296D98]')}
`;

const AiOptions = tw.div`
  w-[80%] flex flex-col gap-[12px]
`;

const AiRow = tw.div`
  flex items-center gap-[10px] flex-wrap
`;

const AiLabel = tw.div`
  [font-weight:550] text-[15px] [color:grey] w-[70px] shrink-0
`;

const Chip = tw.button<{ active?: boolean }>`
  px-[10px] h-[28px] rounded-[14px] text-[13px] cursor-pointer
  [border:1px_solid_#296D98]
  ${(p) => (p.active ? 'bg-[#296D98] text-white' : 'bg-white text-[#296D98]')}
`;

const AiTextInput = tw.input`
  flex-1 min-w-[150px] h-[30px] text-[15px] [border:none] [border-bottom:1px_solid_grey]
  [outline:none] pl-[5px] bg-transparent
`;

const GeneratingOverlay = tw.div`
  absolute inset-[0] z-[20] bg-[rgba(255,255,255,0.92)] rounded-[20px] flex flex-col
  items-center justify-center gap-[10px] text-[#296D98] font-semibold text-center px-[20px]
`;

const TripTitleAndInputArea = tw.div`
  w-[80%] h-[50px] flex items-center justify-center max-tablet:h-auto
`;

const DatePickerWrapper = tw.div`
  w-full h-auto flex gap-[20px] justify-center max-tablet:hidden
`;

const TripTitleInput = tw.input`
  w-[70%] h-[22px] font-medium text-[18px] [border-top:none] [border-right:none]
  [border-left:none] bg-transparent [border-bottom:1px_solid_black] [outline:none] pl-[5px]
  max-tablet:text-[16px]
`;

const EmbarkDateWrpper = tw.div`
  flex flex-col w-[35%] h-auto gap-[10px]
`;

const EmbarkEndDateTitle = tw.div`
  w-full [font-weight:550] text-[16px] [color:grey] max-tablet:text-[15px]
`;

const ModalBackgroud = tw.div`
  w-full h-[100vh] fixed flex justify-center items-center bg-[url(/images/travel2.webp)]
  bg-cover bg-no-repeat bg-[rgb(0,0,0,0.2)] [background-blend-mode:multiply] bg-center
`;

const ConfirmedButton = tw.button`
  w-[80px] h-[30px] bg-[#296D98] text-white text-[14px] font-semibold [border:none]
  rounded-[5px] cursor-pointer
`;

const SmallCalendarWrapper = tw.div`
  hidden max-tablet:flex max-tablet:w-[80%] max-tablet:h-[50%] max-tablet:flex-col
  max-tablet:gap-[10px] max-tablet:items-center max-tablet:justify-center
`;

const SmallCalendarStyle = tw.div`
  rounded-[10px] h-[50px] w-[200px] [background-color:red]
`;

function ChooseDate() {
  const [startDate, setStartDate] = useState(new Date());
  const [finishDate, setFinishDate] = useState(startDate);
  const user = useContext(UserContext);
  const [newScheduleTitle, setNewScheduleTitle] = useState('');
  const navigate = useNavigate();
  const aiAllowed = useAiAccess();
  const { isLoaded: mapsLoaded } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_API_KEY,
    libraries: ['places'],
  });
  const [aiMode, setAiMode] = useState(false);
  const [destination, setDestination] = useState('');
  const [preferences, setPreferences] = useState<string[]>([]);
  const [pace, setPace] = useState<(typeof TRIP_PACES)[number]>('適中');
  const [aiNotes, setAiNotes] = useState('');
  const [generating, setGenerating] = useState('');

  const oneDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.round(Math.abs((startDate.getTime() - finishDate.getTime()) / oneDay));

  const newSchedule = {
    schedule_creator_user_id: user.uid,
    title: newScheduleTitle,
    schedule_id: 1,
    embark_date: startDate.toISOString().split('T')[0],
    end_date: finishDate.toISOString().split('T')[0],
    trip_days: [{ places: [] }],
    members: [
      user.uid,
    ],
    deleted: false,
  };

  useEffect(() => {
    if (!diffDays) { return; }
    const newDay = {
      places: [],
    };
    Array(diffDays)?.fill('').forEach(() => {
      newSchedule.trip_days.push(newDay);
    });
  }, [diffDays, newSchedule.trip_days]);

  const newChatRoom = {
    chat_room_id: '',
    schedule_id: '',
    messages: [],
    creator_user_id: user.uid,
  };

  async function saveSchedule(tripDays: TripDay[]) {
    if (!user.uid) return;
    const createNewScheduleData = doc(collection(db, 'schedules'));
    await setDoc(
      createNewScheduleData,
      ({ ...newSchedule, trip_days: tripDays, schedule_id: createNewScheduleData.id }),
    );
    navigate({ pathname: '/schedule', search: `?id=${createNewScheduleData.id}` });
    const createNewChatRoomData = doc(collection(db, 'chat_rooms'));
    await setDoc(
      createNewChatRoomData,
      ({
        ...newChatRoom,
        schedule_id: createNewScheduleData.id,
        chat_room_id: createNewChatRoomData.id,
      }),
    );
    const userOwnedScheduleArray = doc(db, 'users', user.uid);
    await updateDoc(userOwnedScheduleArray, {
      owned_schedule_ids: arrayUnion(createNewScheduleData.id),
    });
  }

  async function setNewScheduleToDb() {
    if (newScheduleTitle === '') {
      Swal.fire({
        text: '請填寫旅程名稱！',
        icon: 'warning',
      });
      return;
    }
    await saveSchedule(newSchedule.trip_days);
  }

  /** Turns an AI plan into schedule days, swapping each stop for its Google Places match. */
  async function resolveItinerary(itinerary: Itinerary): Promise<TripDay[]> {
    const service = new google.maps.places.PlacesService(document.createElement('div'));
    return Promise.all(itinerary.days.map(async (day) => ({
      places: await Promise.all(day.places.map(async (place): Promise<SchedulePlace> => {
        const match = await findPlace(service, place.search_query);
        return {
          place_title: match?.name ?? place.name,
          place_address: match?.formatted_address ?? place.search_query,
          stay_time: place.stay_time,
          // Firestore rejects undefined fields, so only set place_id when found.
          ...(match?.place_id ? { place_id: match.place_id } : {}),
        };
      })),
    })));
  }

  async function generateScheduleWithAi() {
    if (newScheduleTitle === '' || destination.trim() === '') {
      Swal.fire({ text: '請填寫旅程名稱和目的地！', icon: 'warning' });
      return;
    }
    const days = diffDays + 1;
    if (days > MAX_AI_TRIP_DAYS) {
      Swal.fire({ text: `AI 一次最多排 ${MAX_AI_TRIP_DAYS} 天，請縮短日期`, icon: 'warning' });
      return;
    }
    if (!mapsLoaded) {
      Swal.fire({ text: '地圖服務還在載入，請稍等一下再試', icon: 'info' });
      return;
    }
    try {
      setGenerating('AI 正在幫你排行程，大約需要 30 秒～1 分鐘…');
      const itinerary = await postAi<Itinerary>('/api/ai/itinerary', {
        destination: destination.trim(),
        startDate: startDate.toISOString().split('T')[0],
        days,
        preferences,
        pace,
        notes: aiNotes.trim() || undefined,
      });
      setGenerating('正在用 Google Maps 確認每個景點…');
      const tripDays = await resolveItinerary(itinerary);
      await saveSchedule(tripDays);
      if (itinerary.tips) {
        Swal.fire({ title: '行程排好了！', text: itinerary.tips, icon: 'success' });
      }
    } catch (error) {
      Swal.fire({ text: error instanceof Error ? error.message : 'AI 排行程失敗', icon: 'error' });
    } finally {
      setGenerating('');
    }
  }

  function togglePreference(preference: string) {
    setPreferences((prev) => (prev.includes(preference)
      ? prev.filter((item) => item !== preference)
      : [...prev, preference]));
  }

  return (
    <ModalBackgroud>
      <ModelBox>
        {generating && (
          <GeneratingOverlay>
            <Loading className="m-0 mt-0" />
            {generating}
          </GeneratingOverlay>
        )}
        <Link to="/my-schedules">
          <CloseModalButton>X</CloseModalButton>
        </Link>
        {aiAllowed && (
          <ModeTabs>
            <ModeTab type="button" active={!aiMode} onClick={() => setAiMode(false)}>自己排</ModeTab>
            <ModeTab type="button" active={aiMode} onClick={() => setAiMode(true)}>✨ AI 幫我排</ModeTab>
          </ModeTabs>
        )}
        <TripTitleAndInputArea>
          <TripTitleInput
            required
            type="text"
            placeholder="請填寫旅程名稱..."
            value={newScheduleTitle}
            onChange={(e) => {
              setNewScheduleTitle(e.target.value);
            }}
          />
        </TripTitleAndInputArea>
        <DatePickerWrapper>
          <EmbarkDateWrpper>
            <EmbarkEndDateTitle>請選擇出發日期</EmbarkEndDateTitle>
            <DatePicker
              dateFormat="yyyy/MM/dd"
              selected={startDate}
              onChange={(date: Date | null) => {
                if (date) { setStartDate(date); setFinishDate(date); }
              }}
              selectsStart
              startDate={startDate}
              endDate={finishDate}
              inline
            />
          </EmbarkDateWrpper>
          <EmbarkDateWrpper>
            <EmbarkEndDateTitle>請選擇結束日期</EmbarkEndDateTitle>
            <DatePicker
              dateFormat="yyyy/MM/dd"
              selected={finishDate}
              onChange={(date: Date | null) => { if (date) setFinishDate(date); }}
              selectsEnd
              startDate={startDate}
              endDate={finishDate}
              minDate={startDate}
              inline
            />
          </EmbarkDateWrpper>
        </DatePickerWrapper>
        <SmallCalendarWrapper>
          <EmbarkEndDateTitle>請選擇出發日期</EmbarkEndDateTitle>
          <DatePicker
            dateFormat="yyyy/MM/dd"
            selected={startDate}
            onChange={(date: Date | null) => {
              if (date) { setStartDate(date); setFinishDate(date); }
            }}
            selectsStart
            startDate={startDate}
            endDate={finishDate}
            calendarContainer={SmallCalendarStyle}
          />
          <EmbarkEndDateTitle>請選擇結束日期</EmbarkEndDateTitle>
          <DatePicker
            dateFormat="yyyy/MM/dd"
            selected={finishDate}
            onChange={(date: Date | null) => { if (date) setFinishDate(date); }}
            selectsEnd
            startDate={startDate}
            endDate={finishDate}
            minDate={startDate}
            calendarContainer={SmallCalendarStyle}
          />
        </SmallCalendarWrapper>
        {aiAllowed && aiMode && (
          <AiOptions>
            <AiRow>
              <AiLabel>目的地</AiLabel>
              <AiTextInput
                placeholder="例如：京都、巴黎、台南"
                value={destination}
                maxLength={60}
                onChange={(e) => setDestination(e.target.value)}
              />
            </AiRow>
            <AiRow>
              <AiLabel>偏好</AiLabel>
              {TRIP_PREFERENCES.map((preference) => (
                <Chip
                  key={preference}
                  type="button"
                  active={preferences.includes(preference)}
                  onClick={() => togglePreference(preference)}
                >
                  {preference}
                </Chip>
              ))}
            </AiRow>
            <AiRow>
              <AiLabel>步調</AiLabel>
              {TRIP_PACES.map((option) => (
                <Chip key={option} type="button" active={pace === option} onClick={() => setPace(option)}>
                  {option}
                </Chip>
              ))}
            </AiRow>
            <AiRow>
              <AiLabel>其他需求</AiLabel>
              <AiTextInput
                placeholder="例如：帶長輩、想看楓葉、不吃牛"
                value={aiNotes}
                maxLength={300}
                onChange={(e) => setAiNotes(e.target.value)}
              />
            </AiRow>
          </AiOptions>
        )}
        {aiAllowed && aiMode ? (
          <ConfirmedButton type="button" className="w-[140px]" disabled={Boolean(generating)} onClick={() => generateScheduleWithAi()}>
            ✨ 產生行程
          </ConfirmedButton>
        ) : (
          <ConfirmedButton type="button" onClick={() => setNewScheduleToDb()}>
            OK
          </ConfirmedButton>
        )}
      </ModelBox>

    </ModalBackgroud>
  );
}

export default ChooseDate;
