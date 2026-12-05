import React from 'react';

interface LogoProps {
  className?: string;
  alt?: string;
}

export const ERATION_LOGO_SRC = '/assets/aistudio/Glossy_Green_Ration_Card_Emblem_61c0a419.png';

/**
 * Official e-Ration India Project Emblem.
 */
export const ERationLogo: React.FC<LogoProps> = ({
  className = 'w-12 h-12',
  alt = 'e-Ration India Emblem',
}) => (
  <img
    src={ERATION_LOGO_SRC}
    alt={alt}
    className={`${className} object-contain shrink-0`}
  />
);
