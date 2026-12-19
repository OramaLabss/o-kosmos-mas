import { Lock } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';

interface ProfileSwitchFooterProps {
  onParentCornerClick: () => void;
}

export function ProfileSwitchFooter({ onParentCornerClick }: ProfileSwitchFooterProps) {
  return (
    <footer className="relative z-30 w-full shrink-0 bg-transparent px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
      <div className="mx-auto flex w-full max-w-[1344px] items-center justify-center lg:justify-end">
        <MythButton
          variant="navy"
          size="kid"
          icon={<Lock className="h-5 w-5 stroke-[2.5]" />}
          onClick={onParentCornerClick}
        >
          Parent Corner (Γονείς)
        </MythButton>
      </div>
    </footer>
  );
}
