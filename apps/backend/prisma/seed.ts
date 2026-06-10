import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Idempotent development seed: one artist (with owning user), a genre and theme,
 * an album, and three published songs with varied play/like counts so the
 * directory, artist detail, "new"/"best", charts and search all show data.
 *
 * Re-runnable: unique rows use upsert; album/songs are guarded by a lookup.
 *
 * R2 keys (avatarKey/coverKey) are intentionally left null — real media is set
 * by the upload/processing pipeline, so the UI shows its placeholder fallbacks
 * cleanly instead of requesting objects that don't exist yet.
 */
async function main() {
  const genre = await prisma.genre.upsert({
    where: { slug: 'pop' },
    update: {},
    create: { name: 'Pop', slug: 'pop', description: 'Demo genre for local development.' },
  });

  const theme = await prisma.theme.upsert({
    where: { slug: 'focus' },
    update: {},
    create: { name: 'Focus', slug: 'focus', emoji: '🎧' },
  });

  const user = await prisma.user.upsert({
    where: { email: 'demo.artist@mezik.example' },
    update: {},
    create: {
      email: 'demo.artist@mezik.example',
      username: 'demo_artist',
      displayName: 'Demo Artist',
      role: Role.LISTENER,
      isEmailVerified: true,
    },
  });

  const artist = await prisma.artist.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      stageName: 'Aurora Bloom',
      bio: 'A demo artist seeded for local development.',
      verified: true,
    },
  });

  // Album has no natural unique key, so guard against duplicates on re-run.
  let album = await prisma.album.findFirst({
    where: { artistId: artist.id, title: 'First Light' },
  });
  if (!album) {
    album = await prisma.album.create({
      data: { artistId: artist.id, title: 'First Light', releaseYear: 2026 },
    });
  }

  const songs = [
    { title: 'Golden Hour', playCount: 12_000, likeCount: 820, duration: 213 },
    { title: 'Midnight Signal', playCount: 4_200, likeCount: 150, duration: 188 },
    { title: 'Paper Moons', playCount: 640, likeCount: 31, duration: 240 },
  ];

  for (const s of songs) {
    const existing = await prisma.song.findFirst({
      where: { artistId: artist.id, title: s.title },
    });
    if (existing) continue;

    await prisma.song.create({
      data: {
        title: s.title,
        artistId: artist.id,
        albumId: album.id,
        genreId: genre.id,
        duration: s.duration,
        playCount: s.playCount,
        likeCount: s.likeCount,
        isPublished: true,
        publishedAt: new Date(),
        themes: { create: [{ themeId: theme.id }] },
      },
    });
  }

  const songCount = await prisma.song.count({ where: { artistId: artist.id } });
  console.log(
    `Seed complete: "${artist.stageName}" — ${songCount} songs, genre "${genre.name}", album "${album.title}".`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
