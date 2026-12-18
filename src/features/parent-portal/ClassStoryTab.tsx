import { useState } from 'react';
import { Award } from 'lucide-react';
import { SchoolLogoAvatar } from '../../components/ui/SchoolBrandBadge';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type { ClassStoryPost, Classroom, LaurelPointEvent } from '../../core/types';
import type { ParentTab } from './parentPortalConstants';

export interface ClassStoryTabProps {
  hasLinkedSchool: boolean;
  classroom: Classroom | null;
  classStoryPosts: ClassStoryPost[];
  laurelEvents: LaurelPointEvent[];
  onSelectTab: (next: ParentTab) => void;
}

export function ClassStoryTab({
  hasLinkedSchool,
  classroom,
  classStoryPosts,
  laurelEvents,
  onSelectTab,
}: ClassStoryTabProps) {
  const [storyFilter, setStoryFilter] = useState<'all' | 'posts' | 'laurels'>('all');

  return (
    <section className="flex flex-col gap-5">
      <MythCard
        interactive={false}
        className="flex flex-col gap-4 p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          {hasLinkedSchool && classroom ? (
            <SchoolLogoAvatar
              schoolName={classroom.schoolName}
              logoUrl={classroom.schoolLogoUrl}
              size="sm"
            />
          ) : null}
          <div className="min-w-0">
            <h2 className="text-[20px] font-black text-aegean-navy">
              {hasLinkedSchool && classroom
                ? `Updates from ${classroom.schoolName} • Class Story`
                : 'Class Story & Laurel Celebrations'}
            </h2>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              {hasLinkedSchool && classroom
                ? `Warm classroom updates and positive Laurel Points from ${classroom.teacherDisplayName} at ${classroom.schoolName}.`
                : 'Connect a child to their Greek school classroom to receive teacher updates and Laurel Points.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All Updates' },
              { id: 'posts', label: 'Teacher Story' },
              { id: 'laurels', label: 'Laurel Badges' },
            ] as const
          ).map((f) => (
            <MythButton
              key={f.id}
              variant={storyFilter === f.id ? 'cobalt' : 'white'}
              size="sm"
              onClick={() => setStoryFilter(f.id)}
            >
              {f.label}
            </MythButton>
          ))}
        </div>
      </MythCard>

      {classStoryPosts.length === 0 && laurelEvents.length === 0 ? (
        <MythCard interactive={false} className="p-8 text-center">
          <p className="text-lg font-black text-aegean-navy">No Class Story updates yet</p>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            {classroom
              ? `Updates posted by ${classroom.teacherDisplayName} at ${classroom.schoolName} will appear here.`
              : 'Enter your teacher’s Class Code or Invite Code in School Sync to receive classroom updates and Laurel Points.'}
          </p>
          <div className="mt-4">
            <MythButton variant="cobalt" onClick={() => onSelectTab('school')}>
              Go to School Sync
            </MythButton>
          </div>
        </MythCard>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {storyFilter !== 'laurels' ? (
            <div
              className={`flex flex-col gap-3.5 ${storyFilter === 'all' ? 'lg:col-span-7' : 'lg:col-span-12'}`}
            >
              <h3 className="text-base font-black uppercase tracking-wider text-aegean-navy-muted">
                Class Story Feed ({classStoryPosts.length})
              </h3>
              {classStoryPosts.map((post) => (
                <MythCard interactive={false} key={post.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aegean-cobalt text-cycladic-white font-black text-sm">
                        {post.authorName.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-[15px] font-black text-aegean-navy">
                          {post.authorName} • {post.schoolName}
                        </p>
                        <p className="text-xs font-bold text-aegean-navy-muted">
                          {post.createdAtLabel}
                        </p>
                      </div>
                    </div>
                    {post.childName ? (
                      <MythBadge tone="gold">{post.childName}</MythBadge>
                    ) : (
                      <MythBadge tone="cobalt">Whole Class</MythBadge>
                    )}
                  </div>
                  <p className="mt-3 rounded-2xl border border-olympus-gold-border/40 bg-olympus-cream p-3.5 text-[15px] font-bold leading-relaxed text-aegean-navy">
                    {post.message}
                  </p>
                </MythCard>
              ))}
            </div>
          ) : null}

          {storyFilter !== 'posts' ? (
            <div
              className={`flex flex-col gap-3.5 ${storyFilter === 'all' ? 'lg:col-span-5' : 'lg:col-span-12'}`}
            >
              <h3 className="text-base font-black uppercase tracking-wider text-aegean-navy-muted">
                Laurel Point Awards ({laurelEvents.length})
              </h3>
              {laurelEvents.map((evt) => (
                <MythCard interactive={false} key={evt.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <MythBadge tone="olive" className="tabular-nums">
                      <Award className="h-3.5 w-3.5" />+{evt.points} {evt.skillName}
                    </MythBadge>
                    <span className="text-xs font-bold text-aegean-navy-muted">
                      {evt.createdAtLabel}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[15px] font-black text-aegean-navy">{evt.childName}</p>
                  <p className="mt-0.5 text-sm font-bold text-aegean-navy-muted">{evt.note}</p>
                </MythCard>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
