export type JourneyVideo = {
  id: string;
  assetId: number;
  title: { vi: string; en: string };
  caption: { vi: string; en: string };
};

// GitHub release assets from the private repository ducvietn/videotaxua.
// The browser never sees the repository token: server.js streams these through /api/videos/:id.
export const journeyVideos: JourneyVideo[] = [
  {
    id: 'suongmu',
    assetId: 874306481,
    title: { vi: 'Sương mù Tà Xùa', en: 'Mist over Tà Xùa' },
    caption: { vi: 'Buổi sáng trong sương, khi bản làng còn ngủ.', en: 'A misty morning while the village is still asleep.' },
  },
  {
    id: 'duongdat',
    assetId: 874307175,
    title: { vi: 'Đường đất lên bản', en: 'The dirt road up the village' },
    caption: { vi: 'Con đường đất quen thuộc dẫn tới nhà người thợ.', en: 'The familiar dirt road that leads to the artisan’s home.' },
  },
  {
    id: 'may',
    assetId: 874309126,
    title: { vi: 'Biển mây', en: 'A sea of clouds' },
    caption: { vi: 'Mây tràn qua sống núi khi trời quang.', en: 'Clouds spilling over the ridge on a clear day.' },
  },
];
