import { forwardRef, memo } from 'react';
import { AudioCardProps } from './types';
import { ClipVariant } from './variants/ClipVariant';
import { SynthVariant } from './variants/SynthVariant';

export const AudioCard = memo(forwardRef<HTMLDivElement, AudioCardProps>((props, ref) => {
  if (props.variant === 'clip') {
    const { variant, ...clipProps } = props;
    return <ClipVariant {...clipProps} ref={ref} />;
  }

  if (props.variant === 'synthesis') {
    const { variant, ...synthProps } = props;
    // Synthesis does not typically need ref forwarding for DND in current design,
    // but we can pass it down if we want. Currently SynthVariant doesn't take ref.
    return (
      <div ref={ref} className={props.className} style={props.style}>
        <SynthVariant {...synthProps} />
      </div>
    );
  }

  return null;
}));

AudioCard.displayName = 'AudioCard';
