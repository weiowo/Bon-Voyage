import tw from '@/lib/tw';

const Loading = tw.div`
  m-auto mt-[50px] [border-right:10px_solid_var(--border)] [border-bottom:10px_solid_var(--border)]
  [border-left:10px_solid_var(--border)] rounded-[50%] [border-top:10px_solid_var(--primary)] w-[70px]
  h-[70px] [animation:spinner_3s_linear_infinite]
`;
export default Loading;
