import { Link } from '@/lib/router';
import tw from '@/lib/tw';

const MyArticle = tw.div`
  group cursor-pointer w-[190px] h-[250px] shrink-0 rounded-[16px] overflow-hidden bg-card
  shadow-card outline outline-border transition-all duration-200
  hover:-translate-y-[3px] hover:shadow-glow
  max-desktop:w-[160px] max-desktop:h-[200px] max-mobile-md:w-[160px] max-mobile-md:h-[200px]
`;

export const CoverPhotoInMyArticle = tw.img`
  block w-full h-[50%] object-cover transition-transform duration-500 group-hover:scale-[1.05]
`;

export const MyArticleBelowArea = tw.div`
  relative z-[1] bg-card w-full h-[50%] flex flex-col items-center px-[14px] pt-[12px]
`;

export const MyArticleTitle = tw.div`
  w-full h-[28px] font-semibold text-[16px] text-left text-foreground truncate
`;

export const MyArticleSummary = tw.div`
  w-full h-[30px] text-[13px] text-left font-medium text-muted-foreground
`;

export const StyledLink = tw(Link)`
  cursor-pointer [text-decoration:none] text-foreground [border:none]
`;

export const ArticleTitleAndDeleteIcon = tw.div`
  w-full h-auto flex justify-between
`;

export default MyArticle;
