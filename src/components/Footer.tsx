import { Plane } from 'lucide-react';
import tw from '@/lib/tw';
import { useI18n } from '@/lib/i18n';

const FooterComponent = tw.footer`
  relative w-full shrink-0 mt-[60px] py-[28px] px-[24px] flex items-center justify-between
  gap-[12px] border-t border-solid border-border border-x-0 border-b-0 bg-card
  text-[13px] text-muted-foreground max-tablet:flex-col
`;

function Footer() {
  const { t } = useI18n();
  return (
    <FooterComponent>
      <span className="absolute inset-x-[0] top-[-1px] h-[2px] bg-holo opacity-70" />
      <span className="inline-flex items-center gap-[8px] font-display font-semibold text-foreground">
        <Plane className="size-[15px] -rotate-45 text-brand" />
        Bon Voyage
      </span>
      <span>{t('footer.copyright')}</span>
    </FooterComponent>
  );
}

export default Footer;
