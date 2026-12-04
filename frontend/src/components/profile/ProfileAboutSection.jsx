import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Cake,
  Calendar,
  Compass,
  Globe,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatBirthday } from '../../utils/format';

function formatWebsiteLabel(url = '') {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

export default function ProfileAboutSection({
  profile,
  isSelf,
  postsCount,
  onEdit,
  onSelectTab,
}) {
  const joinedLabel = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : '';

  const followersCount = profile.followers?.length || 0;
  const followingCount = profile.following?.length || 0;
  const friendsCount = profile.friends?.length || 0;

  const missingAction = (label) =>
    isSelf ? (
      <button
        type="button"
        onClick={onEdit}
        className="text-xs font-medium text-accent transition hover:underline"
      >
        + Add {label}
      </button>
    ) : (
      <span className="text-xs text-muted">Not shared</span>
    );

  return (
    <section aria-label="About profile" className="animate-fade-up space-y-4">
      {/* Editorial Bio & Identity Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-[11px] font-semibold tracking-wide text-secondary">
              <Sparkles className="h-3 w-3 text-accent" />
              Profile dossier
            </span>
          </div>

          <div className="flex items-center gap-2">
            {profile.isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified account
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-[11px] font-medium text-muted">
                <ShieldCheck className="h-3.5 w-3.5" /> Standard member
              </span>
            )}
            {isSelf && (
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink transition hover:bg-subtle"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 max-w-2xl">
          {profile.bio ? (
            <p className="font-display text-lg leading-relaxed font-semibold tracking-tight text-ink sm:text-xl">
              “{profile.bio}”
            </p>
          ) : (
            <p className="text-sm text-muted">
              {isSelf ? (
                <>
                  Write a short line that captures what you care about.{' '}
                  <button
                    type="button"
                    onClick={onEdit}
                    className="font-semibold text-accent hover:underline"
                  >
                    Add a bio →
                  </button>
                </>
              ) : (
                `${profile.name.split(' ')[0]} hasn’t added a bio yet.`
              )}
            </p>
          )}
        </div>

        {/* Interactive Presence Strip */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-line pt-5 sm:grid-cols-4">
          {[
            { label: 'Followers', value: followersCount, tab: 'followers' },
            { label: 'Following', value: followingCount, tab: 'following' },
            { label: 'Friends', value: friendsCount, tab: 'friends' },
            { label: 'Posts', value: postsCount, tab: 'posts' },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => onSelectTab?.(stat.tab)}
              className="group rounded-2xl border border-line bg-canvas/70 px-4 py-3 text-left transition hover:border-line-strong hover:bg-subtle"
            >
              <p className="font-display text-xl font-extrabold tracking-tight text-ink">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-muted group-hover:text-secondary">
                {stat.label}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Architectural Bento Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Work & Education Timeline Card */}
        <div className="rounded-3xl border border-line bg-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
              Work & education
            </h2>
            <Compass className="h-4 w-4 text-muted" />
          </div>

          <div className="relative space-y-5 pl-7 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-px before:bg-line">
            <div className="relative">
              <span className="absolute top-0.5 -left-7 inline-flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-accent">
                <Briefcase className="h-3.5 w-3.5" />
              </span>
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                Current role
              </p>
              <div className="mt-0.5 text-sm font-medium text-ink">
                {profile.work || missingAction('your workplace')}
              </div>
            </div>

            <div className="relative">
              <span className="absolute top-0.5 -left-7 inline-flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-secondary">
                <GraduationCap className="h-3.5 w-3.5" />
              </span>
              <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                Education
              </p>
              <div className="mt-0.5 text-sm font-medium text-ink">
                {profile.education || missingAction('your school or university')}
              </div>
            </div>
          </div>
        </div>

        {/* Places Lived Card */}
        <div className="rounded-3xl border border-line bg-card p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wider text-muted uppercase">
              Places lived
            </h2>
            <MapPin className="h-4 w-4 text-muted" />
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-canvas/70 p-3.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <MapPin className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                  Current city
                </p>
                <div className="mt-0.5 text-sm font-semibold text-ink">
                  {profile.location || missingAction('current city')}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-line bg-canvas/70 p-3.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-subtle text-secondary">
                <Home className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                  Hometown
                </p>
                <div className="mt-0.5 text-sm font-semibold text-ink">
                  {profile.hometown || missingAction('hometown')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Details & Links (Full Width) */}
        <div className="rounded-3xl border border-line bg-card p-6 md:col-span-2">
          <h2 className="mb-4 text-xs font-semibold tracking-wider text-muted uppercase">
            Personal details & links
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-line bg-canvas/70 p-4">
              <Heart className="h-4 w-4 text-danger" />
              <p className="mt-2.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                Relationship
              </p>
              <div className="mt-1 text-sm font-semibold text-ink">
                {profile.relationship || missingAction('status')}
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-canvas/70 p-4">
              <Cake className="h-4 w-4 text-warning" />
              <p className="mt-2.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                Birthday
              </p>
              <div className="mt-1 text-sm font-semibold text-ink">
                {profile.birthday ? formatBirthday(profile.birthday) : missingAction('birthday')}
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-canvas/70 p-4">
              <Calendar className="h-4 w-4 text-secondary" />
              <p className="mt-2.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                Member since
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">{joinedLabel}</p>
            </div>

            <div className="rounded-2xl border border-line bg-canvas/70 p-4">
              <Globe className="h-4 w-4 text-accent" />
              <p className="mt-2.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
                Website
              </p>
              <div className="mt-1">
                {profile.website ? (
                  <a
                    href={profile.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1 text-sm font-semibold text-accent hover:underline"
                  >
                    <span className="truncate">{formatWebsiteLabel(profile.website)}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  missingAction('website')
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
