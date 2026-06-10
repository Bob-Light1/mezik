import { render, screen, fireEvent } from '@testing-library/react';
import { MediaImage } from './MediaImage';

const fallback = <span data-testid="fallback">placeholder</span>;

describe('MediaImage', () => {
  it('shows the fallback when neither a key nor a src is given', () => {
    render(<MediaImage alt="cover" fallback={fallback} />);
    expect(screen.getByTestId('fallback')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('renders the image resolved from an object key', () => {
    render(
      <MediaImage
        imageKey="songs/s1/covers/600.webp"
        alt="Song cover"
        className="relative h-12 w-12"
        fallback={fallback}
      />,
    );
    expect(screen.getByRole('img', { name: 'Song cover' })).toBeInTheDocument();
    expect(screen.queryByTestId('fallback')).not.toBeInTheDocument();
  });

  it('falls back to the placeholder when the image fails to load', () => {
    render(
      <MediaImage
        src="https://cdn.r2.dev/avatar.webp"
        alt="Avatar"
        className="relative h-7 w-7"
        fallback={fallback}
      />,
    );
    fireEvent.error(screen.getByRole('img', { name: 'Avatar' }));
    expect(screen.getByTestId('fallback')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
