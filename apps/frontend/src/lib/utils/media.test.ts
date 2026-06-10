import { mediaImageUrl } from './media';

describe('mediaImageUrl', () => {
  it('returns null when there is no key', () => {
    expect(mediaImageUrl(null)).toBeNull();
    expect(mediaImageUrl(undefined)).toBeNull();
    expect(mediaImageUrl('')).toBeNull();
  });

  it('points at the public image endpoint with the key URL-encoded', () => {
    const url = mediaImageUrl('artists/abc/covers/600.webp');
    expect(url).toMatch(/\/media\/image\?key=artists%2Fabc%2Fcovers%2F600\.webp$/);
  });
});
