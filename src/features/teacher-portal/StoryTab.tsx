import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import type { Classroom } from '../../core/types';
import { usePlatformStore } from '../../store/usePlatformStore';
import { showToast } from '../../store/useToastStore';

interface StoryTabProps {
  classroom: Classroom;
}

export function StoryTab({ classroom }: StoryTabProps) {
  const classStoryPosts = usePlatformStore((s) => s.classStoryPosts);
  const laurelEvents = usePlatformStore((s) => s.laurelEvents);
  const postClassStory = usePlatformStore((s) => s.postClassStory);

  const [storyDraft, setStoryDraft] = useState('');

  const handlePostStorySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!storyDraft.trim()) return;
    postClassStory(storyDraft);
    showToast({
      message: 'Class Story posted!',
      subMessage: `Shared with ${classroom.connectedFamilies} connected families.`,
      tone: 'olive',
    });
    setStoryDraft('');
  };

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <MythCard interactive={false} className="p-5 sm:p-6">
          <h2 className="text-[20px] font-black text-aegean-navy">Post Update to Class Story</h2>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Share positive classroom milestones with all {classroom.connectedFamilies} connected
            families.
          </p>
          <form onSubmit={handlePostStorySubmit} className="mt-4 flex flex-col gap-3">
            <label
              htmlFor="teacher-story-textarea"
              className="text-xs font-black uppercase tracking-wider text-aegean-navy-muted"
            >
              Class Announcement
            </label>
            <textarea
              id="teacher-story-textarea"
              rows={4}
              value={storyDraft}
              onChange={(e) => setStoryDraft(e.target.value)}
              placeholder={`e.g. ${classroom.className} explorers unlocked a new Odyssey island today!`}
              className="w-full rounded-2xl border-2 border-aegean-border bg-cycladic-white p-3.5 text-[15px] font-bold text-aegean-navy focus:border-aegean-cobalt focus:outline-none"
            />
            <MythButton
              type="submit"
              variant="cobalt"
              size="portal"
              icon={<Send className="h-4 w-4" />}
            >
              Post to Class Story
            </MythButton>
          </form>
        </MythCard>
      </div>

      <div className="flex flex-col gap-3.5 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h2 className="text-[20px] font-black text-aegean-navy">
            Recent Class Story ({classStoryPosts.length})
          </h2>
          <MythBadge tone="olive" className="tabular-nums">
            {laurelEvents.length} Laurel Events
          </MythBadge>
        </div>

        {classStoryPosts.length === 0 ? (
          <MythCard interactive={false} className="p-6 text-center">
            <p className="text-base font-black text-aegean-navy">No Class Story posts yet</p>
            <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
              Post an announcement on the left or award a Laurel Point to celebrate your class.
            </p>
          </MythCard>
        ) : (
          classStoryPosts.map((post) => (
            <MythCard interactive={false} key={post.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-black text-aegean-navy">
                  {post.authorName} • {post.schoolName}
                </span>
                <div className="flex items-center gap-2">
                  {post.childName ? <MythBadge tone="gold">{post.childName}</MythBadge> : null}
                  <span className="text-xs font-bold text-aegean-navy-muted">
                    {post.createdAtLabel}
                  </span>
                </div>
              </div>
              <p className="mt-2.5 rounded-2xl border border-olympus-gold-border/40 bg-olympus-cream p-3.5 text-[15px] font-bold text-aegean-navy">
                {post.message}
              </p>
            </MythCard>
          ))
        )}
      </div>
    </section>
  );
}
