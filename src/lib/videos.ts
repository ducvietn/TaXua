export type JourneyVideo = {
  id: string;
  assetId: number;
  title: { vi: string; en: string };
};

// GitHub release assets from the private repository ducvietn/videotaxua.
// The browser never sees the repository token: server.js streams these through /api/videos/:id.
export const journeyVideos: JourneyVideo[] = [
  { id: 'suongmu', assetId: 874306481, title: { vi: 'Sương mù Tà Xùa', en: 'Mist over Tà Xùa' } },
  { id: 'duongdat', assetId: 874307175, title: { vi: 'Đường đất lên bản', en: 'The dirt road up the village' } },
  { id: 'may', assetId: 874309126, title: { vi: 'Biển mây', en: 'A sea of clouds' } },
];
