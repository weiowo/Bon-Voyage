import React, { useEffect, useState } from 'react';
import
{
  collection, where, query, onSnapshot,
} from 'firebase/firestore';
import tw from '@/lib/tw';
import db from '../utils/firebase-init';
import MyArticle, {
  CoverPhotoInMyArticle, MyArticleBelowArea, MyArticleTitle, MyArticleSummary, StyledLink,
} from './Cards/Article';
import SectionHeading from './Home/SectionHeading';
import { useI18n } from '../lib/i18n';
import type { Article } from '../types';

const Cover1 = '/images/schedule_cover_rec1.webp';
const Cover2 = '/images/schedule_cover_rec5.webp';
const Cover3 = '/images/schedule_cover_rec3.webp';
const Cover4 = '/images/camping.webp';
const Cover5 = '/images/schedule_cover_rec2.webp';
const Cover6 = '/images/schedule_cover_rec4.webp';

export const defaultArticleCoverPhoto = [Cover1, Cover2, Cover3, Cover4, Cover5, Cover6];

const ArticlesAreaWrapper = tw.section`
  pt-[100px] w-full h-auto flex flex-col items-center max-tablet:pt-[70px]
`;

export const ArticlesBoxesContainer = tw.div`
  justify-center items-center w-[min(1180px,calc(100vw-32px))] h-auto flex mb-[20px] gap-[24px] flex-wrap
  max-tablet:w-[92vw] max-tablet:gap-[20px]
`;

const CheckMoreButton = tw.button`
  h-[44px] px-[22px] rounded-full border border-solid border-border bg-card text-foreground
  font-semibold text-[15px] mt-[16px] cursor-pointer transition-all hover:border-primary
  hover:text-brand hover:shadow-glow
`;

function ArticlesInHome() {
  const { t } = useI18n();
  const [articles, setArticles] = useState<Article[]>();
  useEffect(() => {
    const pulishedArticlesRef = query(collection(db, 'articles'), where('status', '==', 'published'));
    const unsubscribe = onSnapshot(pulishedArticlesRef, (querySnapshot) => {
      const publishedArticlesArray: Article[] = [];
      querySnapshot.forEach((doc) => {
        publishedArticlesArray.push(doc.data() as Article);
      });
      setArticles(publishedArticlesArray);
    });
    return unsubscribe;
  }, []);

  return (
    <ArticlesAreaWrapper>
      <SectionHeading
        eyebrow={t('stories.eyebrow')}
        title={t('stories.title')}
        description={t('stories.description')}
      />
      <ArticlesBoxesContainer>
        {articles ? articles.slice(0, 10).map((item) => (
          <StyledLink key={`/article?art_id=${item?.article_id}&sch_id=${item?.schedule_id}`} to={`/article?art_id=${item?.article_id}&sch_id=${item?.schedule_id}`}>
            <MyArticle key={item?.article_id}>
              <CoverPhotoInMyArticle
                key={item?.schedule_id}
                src={item?.cover_img ? item?.cover_img
                  : defaultArticleCoverPhoto[Math.floor(Math.random()
                        * defaultArticleCoverPhoto.length)]}
              />
              <MyArticleBelowArea>
                <MyArticleTitle key={item?.article_title}>{item?.article_title}</MyArticleTitle>
                <MyArticleSummary key={item?.summary}>
                  {item?.summary?.slice(0, 16)}
                  ...
                </MyArticleSummary>
              </MyArticleBelowArea>
            </MyArticle>
          </StyledLink>
        )) : ''}
      </ArticlesBoxesContainer>
      <StyledLink to="/all-articles">
        <CheckMoreButton>{t('stories.more')}</CheckMoreButton>
      </StyledLink>
    </ArticlesAreaWrapper>

  );
}

export default ArticlesInHome;
