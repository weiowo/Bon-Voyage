import tw from '@/lib/tw';

const RestaurantBox = tw.div`
  flex items-center w-[350px] h-[160px] mt-[20px] cursor-pointer bg-muted pl-[38px]
  rounded-[15px] [border:var(--border)_solid_1px]
  shadow-card outline outline-border
  max-tablet:mt-[15px] max-tablet:w-[330px] max-tablet:pl-[25px] max-mobile:mt-[15px]
  max-mobile:w-[330px] max-mobile:pl-[25px]
`;

export const RestaurantPhoto = tw.img`
  rounded-[20px] w-[105px] h-[105px] mr-[20px] object-cover
`;

export const RestaurantBoxRightContent = tw.div`
  w-auto flex flex-col items-start
`;

export const RestaurantTitle = tw.div`
  text-[16px] mt-[10px] font-semibold [align-self:left] [justify-content:left] text-left
  w-[160px]
`;

export const RestaurantDescription = tw.div`
  text-[10px] mt-[5px] text-muted-foreground
`;

export const RestaurantSeeMoreButton = tw.button`
  h-[28px] px-[14px] rounded-full border border-solid border-border bg-card text-foreground
  text-[12px] font-semibold outline-none mt-[10px] cursor-pointer transition-colors
  hover:border-primary hover:text-brand
`;

export default RestaurantBox;
