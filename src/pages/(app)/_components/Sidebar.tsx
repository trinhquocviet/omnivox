import { ArrowLeftFromLine, ArrowRightToLine } from 'lucide-react';
import { clsx } from 'clsx';
import omnivoxLogoUrl from '@/assets/omnivox-logo.webp';
import omnivoxTextUrl from '@/assets/omnivox-text.svg';
import { AppStatusWidget } from './AppStatusWidget';
import { SidebarNav } from './SidebarNav';
import { useUIStore } from '@/hooks/useUIStore';
import { Expandable } from '@/components/common/Expandable';

export function Sidebar({ urlPathname }: { urlPathname: string }) {
  const { isSidebarExpanded: isExpanded, toggleSidebar } = useUIStore();

  return (
    <aside
      className={clsx(
        "relative m-2 mr-1 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out",
        "bg-surface-container border border-primary/5",
        "shadow-xl rounded-2xl z-30",
        {
          "w-48": isExpanded,
          "w-[74px]": !isExpanded,
        }
      )}
    >
      <div className="w-full flex flex-col py-4 px-2 items-center overflow-x-hidden">
        <div className="mb-6 w-full flex items-center relative h-10 px-2">
          <img src={omnivoxLogoUrl} alt="OmniVox" className="w-10 aspect-square shrink-0" />

          <Expandable in={isExpanded} activeClass="opacity-100 ml-2" inactiveClass="opacity-0 ml-0">
            <img src={omnivoxTextUrl} alt="OmniVox" className="w-28 shrink-0 max-w-none" />
          </Expandable>
        </div>

        <div className="w-full relative flex items-center">
          <div className="flex-grow border-t border-primary/30" />
          <button
            onClick={toggleSidebar}
            className="btn btn-circle btn-xs btn-ghost shrink-0 hover:bg-transparent text-primary/30"
            title="Sidebar toggle"
          >
            {isExpanded && (<ArrowLeftFromLine className="w-3" />)}
            {!isExpanded && (<ArrowRightToLine className="w-3" />)}
          </button>
        </div>

        <SidebarNav urlPathname={urlPathname} isExpanded={isExpanded} />
      </div>

      <Expandable
        in={isExpanded}
        direction="vertical"
        activeClass="opacity-100 mb-2"
        inactiveClass="opacity-0 mb-0"
        containerClass="w-full"
        contentClass="min-w-[12rem]"
      >
        <AppStatusWidget />
      </Expandable>
    </aside>
  );
}
