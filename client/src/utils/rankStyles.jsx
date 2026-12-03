import React from 'react';

// EARIST Red Fox animated SVG icon
export function FoxIcon({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M3 6L7.5 15L12 18.5L16.5 15L21 6L16 9.5L12 11.5L8 9.5L3 6Z"
        fill="#ea580c"
      />
      <path
        d="M8 9.5L12 11.5L16 9.5L16.5 15L12 18.5L7.5 15L8 9.5Z"
        fill="#f97316"
      />
      <path
        d="M7.5 15L12 18.5L10 14L7.5 15Z"
        fill="#ffedd5"
      />
      <path
        d="M16.5 15L12 18.5L14 14L16.5 15Z"
        fill="#ffedd5"
      />
      <polygon points="5.5,8 7.5,12 8,9.5" fill="#ffedd5" />
      <polygon points="18.5,8 16.5,12 16,9.5" fill="#ffedd5" />
      <circle cx="9.5" cy="12" r="0.9" fill="#431407" />
      <circle cx="14.5" cy="12" r="0.9" fill="#431407" />
      <polygon points="11.2,17.2 12.8,17.2 12,18.3" fill="#431407" />
    </svg>
  );
}

export function getForumNameClass(rankTitle) {
  switch (rankTitle) {
    case 'Red Fox Master Scholar':
      return 'forum-name-master';
    case 'Campus Academic Leader':
      return 'forum-name-leader';
    case "Dean's Lister Contributor":
      return 'forum-name-deans';
    case 'Active Scholar':
      return 'forum-name-active';
    default:
      return 'forum-name-freshman';
  }
}

export function ForumName({ name, rankTitle, className = '' }) {
  const isMaster = rankTitle === 'Red Fox Master Scholar';
  const isLeader = rankTitle === 'Campus Academic Leader';
  const forumClass = getForumNameClass(rankTitle);

  return (
    <span className={`inline-flex items-center font-heading ${className}`}>
      {/* Red Fox Master Scholar: Animated Fox Icon on the Left side before name */}
      {isMaster && (
        <span className="fox-animated-icon mr-1.5 flex-shrink-0" title="Red Fox Master Scholar">
          <FoxIcon className="w-3.5 h-3.5 drop-shadow-xs" />
        </span>
      )}

      {/* Campus Academic Leader: Two Twinkling Dots on the Left side before name (No icon) */}
      {isLeader && (
        <span className="leader-particles-left mr-1.5 flex-shrink-0 inline-flex items-center" title="Campus Academic Leader" aria-hidden="true">
          <span className="leader-particle-1" />
          <span className="leader-particle-2" />
        </span>
      )}

      {/* Student Name */}
      <span className={`${forumClass} leading-tight truncate`}>
        {name}
      </span>
    </span>
  );
}
