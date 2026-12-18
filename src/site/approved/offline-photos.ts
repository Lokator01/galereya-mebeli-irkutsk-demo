// The standalone HTML needs only one embedded copy of each photo.
export const offlinePhotos = import.meta.glob<string>('./*-{721,864}.webp', {eager: true, query: '?inline', import: 'default'})
