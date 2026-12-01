import tw from '@/lib/tw';

const AttractionBox = tw.div`
  flex flex-col items-center w-[250px] h-auto mt-[30px] cursor-pointer
  max-laptop:w-[200px] max-tablet-lg:w-[180px] max-tablet:w-[250px] max-mobile:w-[170px]
`;

export const AttractionPhotoContainer = tw.div`
  rounded-[20px] inline-block w-[200px] h-[240px] overflow-hidden max-laptop:w-[200px]
  max-tablet-lg:w-[180px] max-tablet:w-[200px] max-tablet:h-[240px] max-mobile:w-[170px]
`;

export const AttractionPhoto = tw.img`
  rounded-[20px] block w-[200px] h-[240px] object-cover [transition:0.5s_all_ease-in-out]
  hover:[transform:scale(1.2)] max-laptop:w-[200px] max-tablet-lg:w-[180px]
  max-tablet:w-[200px] max-tablet:h-[240px] max-mobile:w-[170px]
`;

export const AttractionTitle = tw.div`
  text-[14px] mt-[10px] font-medium text-muted-foreground
`;

export const AttractionDescription = tw.div`
  text-[10px] mt-[5px]
`;

export const AttractionSeeMoreButton = tw.button`
  h-[28px] px-[14px] rounded-full border border-solid border-border bg-card text-foreground
  text-[12px] font-semibold outline-none mt-[10px] cursor-pointer transition-colors
  hover:border-primary hover:text-brand
`;

export default AttractionBox;
