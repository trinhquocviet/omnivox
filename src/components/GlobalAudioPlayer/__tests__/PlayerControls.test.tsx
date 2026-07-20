import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PlayerControls } from '../PlayerControls';
import { Howl } from 'howler';

describe('PlayerControls', () => {
  const defaultProps = {
    isPlaying: false,
    isMuted: false,
    howlInstance: { pause: vi.fn() } as unknown as Howl,
    togglePlay: vi.fn(),
    hidePlayer: vi.fn(),
    setIsMuted: vi.fn(),
  };

  it('renders Play button when not playing', () => {
    render(
      <PlayerControls {...defaultProps}>
        <div>Middle Content</div>
      </PlayerControls>
    );
    expect(screen.getByTitle('Play/Pause')).toBeInTheDocument();
  });

  it('renders Pause button when playing', () => {
    render(
      <PlayerControls {...defaultProps} isPlaying={true}>
        <div>Middle Content</div>
      </PlayerControls>
    );
    expect(screen.getByTitle('Play/Pause')).toBeInTheDocument();
  });

  it('calls togglePlay when Play/Pause is clicked', () => {
    render(
      <PlayerControls {...defaultProps}>
        <div>Middle Content</div>
      </PlayerControls>
    );
    fireEvent.click(screen.getByTitle('Play/Pause'));
    expect(defaultProps.togglePlay).toHaveBeenCalled();
  });

  it('calls setIsMuted when Mute/Unmute is clicked', () => {
    render(
      <PlayerControls {...defaultProps}>
        <div>Middle Content</div>
      </PlayerControls>
    );
    fireEvent.click(screen.getByTitle('Mute/Unmute'));
    expect(defaultProps.setIsMuted).toHaveBeenCalledWith(true);
  });

  it('calls hidePlayer and pauses howler when Close is clicked', () => {
    render(
      <PlayerControls {...defaultProps}>
        <div data-testid="child">Info</div>
      </PlayerControls>
    );

    fireEvent.click(screen.getByTitle('Close'));
    expect(defaultProps.howlInstance!.pause).toHaveBeenCalled();
    expect(defaultProps.hidePlayer).toHaveBeenCalled();
  });

  it('renders children correctly', () => {
    render(
      <PlayerControls {...defaultProps}>
        <div data-testid="middle-child">Middle Content</div>
      </PlayerControls>
    );
    expect(screen.getByTestId('middle-child')).toBeInTheDocument();
    expect(screen.getByText('Middle Content')).toBeInTheDocument();
  });
});
