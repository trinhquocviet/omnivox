import { Mic, Users, AudioLines, Library, Boxes, Settings } from 'lucide-react';
import { clsx } from 'clsx';
import { Expandable } from '@/components/common/Expandable';

interface SidebarNavProps {
  urlPathname: string;
  isExpanded: boolean;
}

const navItems = [
  { name: 'Generate', href: '/', icon: Mic },
  { name: 'Profiles', href: '/profiles', icon: Users },
  { name: 'Syntheses', href: '/syntheses', icon: AudioLines },
  { name: 'Stories', href: '/stories', icon: Library },
  { name: 'Models', href: '/models', icon: Boxes },
  { name: 'Settings', href: '/settings', icon: Settings },
];

function NavItem({ item, urlPathname, isExpanded }: { item: typeof navItems[0], urlPathname: string, isExpanded: boolean }) {
  const isActive = urlPathname === item.href || (item.href !== '/' && urlPathname.startsWith(item.href));
  const Icon = item.icon;

  return (
    <li className="list-none">
      <a
        href={item.href}
        title={!isExpanded ? item.name : undefined}
        className={clsx(
          'flex w-full items-center rounded-full text-sm font-medium transition-colors duration-200 cursor-pointer',
          {
            'bg-primary/10 text-primary': isActive,
            'text-base-content/70 hover:text-base-content hover:bg-base-200/50': !isActive,
          }
        )}
      >
        <div className={clsx("flex items-center justify-center shrink-0 rounded-full transition-colors duration-200", {
          "w-10 h-10 bg-primary text-primary-content shadow-sm": isActive,
          "w-10 h-10 text-base-content/70 bg-transparent": !isActive,
        })}>
          <Icon className="w-5 h-5" />
        </div>

        <Expandable in={isExpanded} activeClass="opacity-100 ml-3" inactiveClass="opacity-0 ml-0">
          <span className="whitespace-nowrap pr-4">
            {item.name}
          </span>
        </Expandable>
      </a>
    </li>
  );
}

export function SidebarNav({ urlPathname, isExpanded }: SidebarNavProps) {
  return (
    <ul className={clsx("w-full space-y-2 p-0 mt-2 transition-all duration-300 ease-in-out px-2")}>
      {navItems.map((item) => (
        <NavItem key={item.name} item={item} urlPathname={urlPathname} isExpanded={isExpanded} />
      ))}
    </ul>
  );
}
