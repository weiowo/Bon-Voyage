import React from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
}

/** Centered heading used by every home-page section. */
export default function SectionHeading({ eyebrow, title, description }: SectionHeadingProps) {
  return (
    <div className="mx-auto mb-[36px] max-w-[640px] px-[16px] text-center max-tablet:mb-[24px]">
      <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.22em] text-holo w-fit mx-auto">
        {eyebrow}
      </p>
      <h2 className="m-0 mt-[8px] font-display text-[34px] font-bold tracking-[-0.02em] text-foreground max-tablet:text-[26px]">
        {title}
      </h2>
      {description && (
        <p className="m-0 mt-[10px] text-[15px] leading-[1.7] text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
