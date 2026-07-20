import { useRef } from 'react';
import { Transition } from 'react-transition-group';
import { clsx } from 'clsx';

interface ExpandableProps {
  in: boolean;
  children: React.ReactNode;
  direction?: 'horizontal' | 'vertical';
  activeClass?: string;
  inactiveClass?: string;
  containerClass?: string;
  contentClass?: string;
}

export function Expandable({
  in: inProp,
  children,
  direction = 'horizontal',
  activeClass = 'opacity-100 ml-2',
  inactiveClass = 'opacity-0 ml-0',
  containerClass = 'items-center',
  contentClass = 'min-w-max'
}: ExpandableProps) {
  const nodeRef = useRef<HTMLDivElement>(null);

  const isHorizontal = direction === 'horizontal';
  const gridTemplateProp = isHorizontal ? 'gridTemplateColumns' : 'gridTemplateRows';

  return (
    <Transition in={inProp} timeout={300} unmountOnExit nodeRef={nodeRef}>
      {state => {
        const isEntered = state === 'entering' || state === 'entered';
        
        return (
          <div
            ref={nodeRef}
            className={clsx(
              "grid transition-all duration-300 ease-in-out",
              containerClass,
              isEntered ? activeClass : inactiveClass
            )}
            style={{ [gridTemplateProp]: isEntered ? '1fr' : '0fr' }}
          >
            <div className={clsx("overflow-hidden", contentClass)}>
              {children}
            </div>
          </div>
        );
      }}
    </Transition>
  );
}
