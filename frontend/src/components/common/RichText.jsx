import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';

const TOKEN_RE = /(#[\p{L}\p{N}_]+|@[a-z0-9._-]*[a-z0-9_-]|https?:\/\/[^\s<]+)/giu;

/** Renders post/comment text with live #hashtag, @mention, and URL links plus "See more". */
export default function RichText({ text, className = '', clamp = 320 }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;

  const isLong = text.length > clamp;
  const shown = isLong && !expanded ? `${text.slice(0, clamp).trimEnd()}…` : text;
  const parts = shown.split(TOKEN_RE);

  return (
    <p className={`whitespace-pre-line break-words ${className}`}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (idx % 2 === 1) {
          if (part.startsWith('#')) {
            return (
              <Link
                key={idx}
                to={`/hashtag/${encodeURIComponent(part.slice(1).toLowerCase())}`}
                className="font-medium text-accent hover:underline"
              >
                {part}
              </Link>
            );
          }
          if (part.startsWith('@')) {
            return (
              <Link
                key={idx}
                to={`/profile/${part.slice(1).toLowerCase()}`}
                className="font-medium text-accent hover:underline"
              >
                {part}
              </Link>
            );
          }
          return (
            <a
              key={idx}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent"
            >
              {part.replace(/^https?:\/\//, '').slice(0, 48)}
              {part.replace(/^https?:\/\//, '').length > 48 ? '…' : ''}
            </a>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
      {isLong && (
        <>
          {' '}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="font-semibold text-muted hover:text-ink"
          >
            {expanded ? 'See less' : 'See more'}
          </button>
        </>
      )}
    </p>
  );
}
