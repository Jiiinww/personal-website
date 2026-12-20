import React from 'react';
import type { IconDefinition } from '@fortawesome/fontawesome-common-types';

// A Font Awesome icon drawn as inline SVG, from Font Awesome's own SVG package (same version, 6.5.1).
// It replaces the icon font from cdnjs: that was a third-party stylesheet plus two fonts (~370 KB) for the
// seven icons the homepage shows. The markup keeps the font's shape so nothing around it moves: an <i>
// (inline-block, line-height 1 unless a text size class sets its own, as before) holding the glyph, now an
// SVG 1em tall, as wide as the icon, 0.125em below the baseline, in the text colour (index.css).
const FaIcon: React.FC<{ icon: IconDefinition; className?: string }> = ({ icon, className = '' }) => {
  const [w, h, , , path] = icon.icon;
  return (
    <i className={`fa-i ${className}`.trim()} aria-hidden="true">
      <svg className="fa-svg" viewBox={`0 0 ${w} ${h}`} style={{ width: `${w / h}em` }} focusable="false">
        <path fill="currentColor" d={Array.isArray(path) ? path.join(' ') : path} />
      </svg>
    </i>
  );
};

export default FaIcon;
