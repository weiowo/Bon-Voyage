import tw from '@/lib/tw';

const SchedulesWrapper = tw.div`
  w-[95%] h-[95%] flex flex-col items-center overflow-auto
  [&::-webkit-scrollbar-track]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-track]:rounded-[10px] [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-[10px]
  [&::-webkit-scrollbar-thumb]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-thumb]:bg-muted
`;

export const ConfirmDayButton = tw.button`
  w-[20%] h-[35px]
  bg-holo
  rounded-[25px] [border:none] text-white font-semibold text-[16px] cursor-pointer
`;

export const CurrentSchedulesTitle = tw.div`
  w-full h-[30px] text-[17px] font-semibold mt-[20px] mb-[10px]
`;

export const ScheduleBoxWrapper = tw.div`
  flex [flex-flow:wrap] h-auto w-auto items-center justify-center gap-[15px] pt-[10px]
  pb-[20px] pl-[2px] after:content-[""] after:w-[220px] overflow-auto
  [&::-webkit-scrollbar-track]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-track]:rounded-[10px] [&::-webkit-scrollbar-track]:bg-transparent
  [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar]:bg-transparent
  [&::-webkit-scrollbar-thumb]:rounded-[10px]
  [&::-webkit-scrollbar-thumb]:[-webkit-box-shadow:transparent]
  [&::-webkit-scrollbar-thumb]:bg-muted
`;

export const ScheduleBox = tw.div<{ clicked?: boolean }>`
  flex items-center w-[220px] h-[60px] rounded-[10px] cursor-pointer
  shadow-card outline outline-border hover:bg-primary/20
  ${(p) => (p.clicked ? 'bg-primary/20' : 'bg-muted')}
`;

export const ScheduleTitle = tw.div`
  w-[170px] text-left h-auto font-medium text-[15px] ml-[20px]
`;

export const ChooseButton = tw.button<{ clicked?: boolean }>`
  flex items-center justify-center w-[60px] h-[25px] rounded-[10px]
  [border:1px_solid_var(--brand)] text-[13px] [font-weight:550] mr-[10px] cursor-pointer
  ${(p) => (p.clicked ? 'bg-muted' : 'bg-card')}
  ${(p) => (p.clicked ? 'text-white' : 'text-foreground')}
`;

export default SchedulesWrapper;
