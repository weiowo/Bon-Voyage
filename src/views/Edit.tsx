import
{
  doc, getDoc,
  updateDoc,
} from 'firebase/firestore';
import { HashLink, useLocation, useNavigate } from '@/lib/router';
import React, { useEffect } from 'react';
import { useImmer } from 'use-immer';
import type { Draft } from 'immer';
import {
  ref, uploadBytes,
  getDownloadURL,
} from 'firebase/storage';
import tw from '@/lib/tw';
import db, { auth, storage } from '../utils/firebase-init';

import HeaderComponent from '../components/Headers/GreyHeader';
import type { Article } from '../types';

/** Each user uploads under images/{uid}/, so nobody can overwrite another's photo. */
function storyImageRef(file: File) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to upload photos');
  return ref(storage, `images/${uid}/${Date.now()}-${file.name}`);
}

const PageWrapper = tw.div`
  w-full h-[100vh]
`;

const ArticleCoverImage = tw.div`
  w-full h-[260px] relative bg-holo-wash max-tablet-lg:h-[180px]
`;

const ArticlePageBelowPart = tw.div`
  w-full h-[500px] flex-col items-center flex
`;

const ArticleEditPart = tw.div`
  w-[75vw] h-auto flex justify-center max-tablet-lg:w-[85vw]
`;

const ArticleCoverPhoto = tw.input`
  hidden
`;

const ArticleCoverPhotoWrapper = tw.label`
  w-[50vw] h-[350px] ml-[5px] mt-[2px] rounded-[3px] [outline:none] [border:none]
  bg-[url(/images/cover_photo_default.webp)] bg-cover bg-no-repeat
  [background-blend-mode:multiply] bg-center shrink-0
  shadow-card outline outline-border cursor-pointer object-cover max-tablet-lg:w-[55vw]
  max-tablet-sm:w-[80vw]
`;

const Description = tw.textarea`
  pl-[10px] pt-[10px] w-[calc(50vw_-_3px)] ml-[3px] mb-[10px] h-[100px] text-[16px]
  mt-[20px] [outline:none] shrink-0 rounded-[5px] [border:none] bg-transparent [resize:none]
  shadow-card outline outline-border max-tablet-lg:w-[calc(55vw_-_3px)]
  max-tablet-lg:mt-[10px] max-tablet-sm:w-[80vw]
`;

const ArticleTitleButtonArea = tw.div`
  w-[75vw] h-auto flex max-tablet-lg:w-[85vw] max-tablet-lg:justify-between
  max-tablet-lg:gap-[0px]
`;

const ArticleTitle = tw.input`
  w-[55vw] h-auto text-[35px] font-semibold text-left mt-[20px] mb-[20px] [outline:none]
  [border:none] max-tablet-lg:w-[60vw] max-tablet-sm:w-[50vw] max-tablet-sm:text-[27px]
`;

const EditingPart = tw.div`
  w-[55vw] h-[600px] flex flex-col items-start gap-[5px] overflow-auto
  [&::-webkit-scrollbar-track]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-track]:rounded-[10px] [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-[10px]
  [&::-webkit-scrollbar-thumb]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-thumb]:bg-muted max-tablet-lg:w-[60vw] max-tablet-sm:w-[85vw]
`;

const PlaceArea = tw.div`
  w-[calc(50vw_-_3px)] flex flex-col items-start max-tablet-lg:w-[calc(55vw_-_3px)]
  max-tablet-sm:w-[80vw]
`;

const ScheduleSummaryPart = tw.div`
  w-[20vw] h-auto flex flex-col gap-[15px] ml-[20px] pl-[10px] max-tablet-lg:w-[25vw]
  max-tablet-sm:hidden
`;

const ScheduleSummaryDayAndPlacePart = tw.div`
  flex w-[20vw] h-auto gap-[10px] items-start pl-[15px] max-tablet-lg:w-[25vw]
`;

const ScheduleSummaryDayPart = tw.div`
  w-[5vw] h-auto rounded-[2px] bg-primary text-white [font-weight:550] gap-[10px]
  max-tablet-lg:w-[7vw]
`;

const ScheduleSummaryPlacePart = tw.div`
  w-[15vw] h-auto flex flex-col gap-[8px] max-tablet-lg:w-[18vw]
`;

const SummaryPlaceTitle = tw.div`
  font-medium text-[15px] text-left
`;

const DayTitle = tw.div`
  flex items-center justify-center w-[70px] h-[30px] bg-primary rounded-[3px]
  tracking-[2px] [font-weight:550] text-white
`;

const PlaceTitle = tw.div`
  flex items-center [justify-content:left] w-auto h-[30px] pl-[10px] mb-[0px] mr-[20px]
  font-semibold text-[18px] tracking-[2px] max-tablet-lg:h-[40px]
`;

const PlaceImg = tw.img`
  w-[100px] h-[100px] relative shadow-card outline outline-border
`;

const ImgDisplayArea = tw.div`
  flex w-[55vw] h-auto gap-[10px] ml-[10px] relative
`;

const DeletePlaceImgButton = tw.button`
  absolute top-[5px] right-[5px] z-[10] rounded-[50%] cursor-pointer [background-color:red]
  text-white [font-weight:550] h-[20px] w-[20px] [border:none]
`;

const ButtonArea = tw.div`
  w-[20vw] h-auto flex items-center [justify-content:left] gap-[20px] ml-[15px]
  max-tablet-sm:w-[20vw] max-tablet-sm:gap-[10px] max-tablet-sm:ml-[0px] max-mobile-md:w-[30vw]
`;

const SaveButton = tw.button`
  w-[70px] h-[40px] bg-primary text-white rounded-[5px] [border:none] text-[16px]
  cursor-pointer font-semibold shrink-0 max-tablet-sm:w-[50px] max-tablet-sm:text-[13px]
  max-mobile-md:w-[50px] max-mobile-md:text-[13px]
`;

const PublishedButton = tw.button`
  w-[70px] h-[40px] bg-primary text-white rounded-[5px] [border:none] cursor-pointer
  text-[16px] font-semibold shrink-0 max-tablet-sm:w-[50px] max-tablet-sm:text-[13px]
  max-mobile-md:w-[50px] max-mobile-md:text-[13px]
`;

function EditPage() {
  const [article, setArticle] = useImmer<Article | undefined>(undefined);
  const navigate = useNavigate();
  /** Applies `recipe` only once the article has loaded. */
  const updateArticle = (recipe: (draft: Draft<Article>) => void) => {
    setArticle((draft) => {
      if (draft) recipe(draft);
    });
  };

  async function uploadCoverImg(imageData: File | null | undefined) {
    if (!imageData) return;
    const imgRef = storyImageRef(imageData);
    await uploadBytes(imgRef, imageData);
    const url = await getDownloadURL(imgRef);
    updateArticle((draft) => {
      draft.cover_img = url;
    });
  }

  async function uploadImg(
    dayIndex: number,
    placeIndex: number,
    placeImgaeData: File | null | undefined,
  ) {
    if (!placeImgaeData) return;
    const imgRef = storyImageRef(placeImgaeData);
    await uploadBytes(imgRef, placeImgaeData);
    const url = await getDownloadURL(imgRef);
    updateArticle((draft) => {
      draft.trip_days[dayIndex].places[placeIndex].place_imgs.push(url);
    });
  }

  const { search } = useLocation();
  const currentArticleId = new URLSearchParams(search).get('art_id');
  const currentScheduleId = new URLSearchParams(search).get('sch_id');

  useEffect(() => {
    if (!currentArticleId) return;
    const articleId = currentArticleId;
    async function getCertainArticle() {
      const docRef = doc(db, 'articles', articleId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setArticle(docSnap.data() as Article);
      }
    }
    getCertainArticle();
  }, [currentArticleId, setArticle]);

  function updateArticleTitle(articleTitle: string) {
    updateArticle((draft) => {
      draft.article_title = articleTitle;
    });
  }

  function updateArticleSummary(articleSummary: string) {
    updateArticle((draft) => {
      draft.summary = articleSummary;
    });
  }

  function updatePlaceDescription(placeDescription: string, dayIndex: number, placeIndex: number) {
    updateArticle((draft) => {
      draft.trip_days[dayIndex].places[placeIndex].place_description = placeDescription;
    });
  }

  function deletePlaceImg(dayIndex: number, placeIndex: number, photoIndex: number) {
    updateArticle((draft) => {
      draft.trip_days[dayIndex].places[placeIndex].place_imgs = draft.trip_days[dayIndex]
        .places[placeIndex].place_imgs.filter(
          (deletePhotoItem, deletePhotoIndex) => deletePhotoIndex !== photoIndex,
        );
    });
  }

  async function SaveArticle() {
    if (!currentArticleId) { return; }
    if (currentArticleId && article) {
      const articleRef = doc(db, 'articles', currentArticleId);
      await updateDoc(articleRef, { ...article });
    }
  }

  async function PublishArticle() {
    if (!currentArticleId) { return; }
    if (currentArticleId) {
      const articleRef = doc(db, 'articles', currentArticleId);
      await updateDoc(articleRef, { ...article, status: 'published' });
      navigate({ pathname: '/article', search: `?art_id=${currentArticleId}&sch_id=${currentScheduleId}` });
    }
  }

  return (
    <>
      <HeaderComponent />
      <PageWrapper>
        <ArticleCoverImage />
        <ArticlePageBelowPart>
          <ArticleTitleButtonArea>
            <ArticleTitle
              required
              value={article ? article?.article_title : ''}
              onChange={(e) => { updateArticleTitle(e.target.value); }}
            />
            <ButtonArea>
              <a href="/my-articles">
                <SaveButton onClick={() => SaveArticle()}>儲存</SaveButton>
              </a>
              <PublishedButton onClick={() => PublishArticle()}>發布</PublishedButton>
            </ButtonArea>
          </ArticleTitleButtonArea>
          <ArticleEditPart>
            <EditingPart>
              <ArticleCoverPhotoWrapper
                htmlFor="photo"
              >
                <ArticleCoverPhoto
                  type="file"
                  id="photo"
                  onChange={(e) => {
                    uploadCoverImg(e.target.files?.[0]);
                  }}
                />
                {article?.cover_img ? (
                  <img
                    alt="cover"
                    src={article?.cover_img}
                    style={{ width: '50vw', height: '350px' }}
                  />
                )
                  : ''}
              </ArticleCoverPhotoWrapper>
              <Description
                placeholder="寫點關於這次行程的整體描述吧～"
                cols={40}
                rows={5}
                onChange={(e) => { updateArticleSummary(e.target.value); }}
              />
              {article ? article?.trip_days?.map((dayItem, dayIndex) => (
                <>
                  <DayTitle id={`day-${dayIndex + 1}`}>
                    第
                    {dayIndex + 1}
                    天
                  </DayTitle>
                  <div>
                    {dayItem?.places.map((placeItem, placeIndex) => (
                      <PlaceArea id={`place-${dayIndex + 1}-${placeIndex + 1}`}>
                        <div style={{ display: 'flex', textAlign: 'left', alignItems: 'center' }}>
                          <PlaceTitle>
                            {placeItem.place_title}
                          </PlaceTitle>
                          <label
                            htmlFor={`photo-${dayIndex}-${placeIndex}`}
                            style={{
                              width: '80px',
                              height: '30px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: 'var(--primary)',
                              borderRadius: '3px',
                              cursor: 'pointer',
                              marginRight: '10px',
                              fontSize: 14,
                              color: 'white',
                              fontWeight: 600,
                              objectFit: 'cover',
                              flexShrink: 0,
                            }}
                          >
                            <input
                              type="file"
                              id={`photo-${dayIndex}-${placeIndex}`}
                              style={{ display: 'none' }}
                              onChange={(e) => {
                                uploadImg(dayIndex, placeIndex, e.target.files?.[0]);
                              }}
                            />
                            上傳照片
                          </label>
                        </div>
                        <ImgDisplayArea>
                          {article?.trip_days?.[dayIndex]
                            ?.places?.[placeIndex]?.place_imgs?.map((item, photoIndex) => (
                              <div style={{ position: 'relative' }}>
                                <PlaceImg src={item} alt="place-img" />
                                <DeletePlaceImgButton
                                  type="button"
                                  onClick={() => deletePlaceImg(dayIndex, placeIndex, photoIndex)}
                                >
                                  X
                                </DeletePlaceImgButton>
                              </div>
                            ))}
                        </ImgDisplayArea>
                        <Description
                          placeholder="寫點關於景點的描述吧～"
                          cols={40}
                          rows={5}
                          value={placeItem.place_description}
                          onChange={(e) => {
                            updatePlaceDescription(e.target.value, dayIndex, placeIndex);
                          }}
                        />
                      </PlaceArea>
                    ))}
                  </div>
                </>
              )) : ''}
            </EditingPart>
            <ScheduleSummaryPart>
              {article ? article?.trip_days?.map((dayItem, dayIndex) => (
                <ScheduleSummaryDayAndPlacePart>
                  <HashLink style={{ textDecoration: 'none' }} smooth to={{ pathname: '/edit', search, hash: `day-${dayIndex + 1}` }}>
                    <ScheduleSummaryDayPart>
                      第
                      {dayIndex + 1}
                      天
                    </ScheduleSummaryDayPart>
                  </HashLink>
                  <div style={{
                    height: '20px', width: '2px', backgroundColor: 'var(--foreground)', marginTop: '2px',
                  }}
                  />
                  <ScheduleSummaryPlacePart>
                    {dayItem?.places ? dayItem?.places.map((placeItem, placeIndex) => (
                      <HashLink style={{ textDecoration: 'none', color: 'var(--foreground)' }} smooth to={{ pathname: '/edit', search, hash: `place-${dayIndex + 1}-${placeIndex + 1}` }}>
                        <SummaryPlaceTitle>
                          {placeItem.place_title ? placeItem.place_title : '沒有景點唷'}
                        </SummaryPlaceTitle>
                      </HashLink>
                    )) : ''}
                  </ScheduleSummaryPlacePart>
                </ScheduleSummaryDayAndPlacePart>
              )) : ''}
            </ScheduleSummaryPart>
          </ArticleEditPart>
        </ArticlePageBelowPart>
      </PageWrapper>
    </>
  );
}

export default EditPage;
