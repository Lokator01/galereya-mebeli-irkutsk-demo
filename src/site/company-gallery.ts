/** Native gallery for cleared photographs from this exact salon. */
const sections = { kitchen: 'Кухни', storage: 'Шкафы и прихожие', bedroom: 'Спальни' } as const
type Room = keyof typeof sections
export type CompanyPhoto = {
  room: Room
  title: string
  fileStem: string
  width: number
  height: number
  alt: string
  caption: string
  source: string
  approvedForDemo: true
}

export const approvedPhotos: CompanyPhoto[] = [
  {
    room: 'kitchen', title: 'Графит и дерево',
    fileStem: 'salon-fasady',
    width: 1440,
    height: 810,
    alt: 'Кухня с тёмными и деревянными фасадами и образцами отделки на столешнице',
    caption: 'Экспозиция салона · кухня с образцами фасадов',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629370',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Мягкое изголовье',
    fileStem: 'salon-krovat-myagkaya',
    width: 1080,
    height: 1440,
    alt: 'Кровать с тёмным мягким изголовьем и жёлтым покрывалом',
    caption: 'Экспозиция салона · кровать с мягким изголовьем',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686702',
    approvedForDemo: true,
  },
  {
    room: 'storage', title: 'Светлая прихожая',
    fileStem: 'salon-prihozhaya',
    width: 721,
    height: 1280,
    alt: 'Светлый комплект для прихожей со шкафом, зеркалом и открытыми нишами',
    caption: 'Экспозиция салона · мебель для прихожей',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688661',
    approvedForDemo: true,
  },
  {
    room: 'storage', title: 'Распашные шкафы',
    fileStem: 'salon-shkafy',
    width: 1080,
    height: 1918,
    alt: 'Ряд серых распашных шкафов с длинными золотистыми ручками',
    caption: 'Экспозиция салона · распашные шкафы',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629383',
    approvedForDemo: true,
  },
  {
    room: 'kitchen', title: 'Угловая в терракоте',
    fileStem: 'salon-uglovaya-kuhnya',
    width: 1440,
    height: 1920,
    alt: 'Угловая кухня с терракотовыми фасадами и светлой столешницей в выставочном зале',
    caption: 'Экспозиция салона · угловая кухня',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560315091028',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Белая кровать',
    fileStem: 'salon-krovat-belaya',
    width: 1080,
    height: 1440,
    alt: 'Белая кровать с перекрестиями на изголовье и матрасом',
    caption: 'Экспозиция салона · белая кровать с матрасом',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686704',
    approvedForDemo: true,
  },
  {
    room: 'kitchen', title: 'Зелёные фасады',
    fileStem: 'salon-kuhnya-zelenaya',
    width: 721,
    height: 1280,
    alt: 'Прямая кухня с рифлёными зелёными нижними фасадами и фартуком под камень',
    caption: 'Экспозиция салона · прямая кухня с зелёными фасадами',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688660',
    approvedForDemo: true,
  },
  {
    room: 'kitchen', title: 'Кухня с витринами',
    fileStem: 'salon-kuhnya-svetlaya',
    width: 1200,
    height: 675,
    alt: 'Светлая угловая кухня с подсвеченными верхними витринами',
    caption: 'Экспозиция салона · светлая кухня с витринами',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629339',
    approvedForDemo: true,
  },
  {
    room: 'storage', title: 'Комод и тумба',
    fileStem: 'salon-komod-i-tumba',
    width: 721,
    height: 1280,
    alt: 'Тёмные комод и низкая тумба на ножках в выставочном зале',
    caption: 'Экспозиция салона · комод и низкая тумба',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688663',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Кровать с панельным изголовьем',
    fileStem: 'salon-spalnya-komplekt',
    width: 721,
    height: 1280,
    alt: 'Кровать с панельным изголовьем, белая тумба и образцы обивки на покрывале',
    caption: 'Экспозиция салона · кровать с образцами обивки',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688664',
    approvedForDemo: true,
  },
  {
    room: 'storage', title: 'Прихожая с открытой вешалкой',
    fileStem: 'salon-prihozhaya-otkrytaya',
    width: 1080,
    height: 1440,
    alt: 'Открытая прихожая с крючками, полками, мягким сиденьем и высоким зеркалом',
    caption: 'Экспозиция салона · открытая прихожая с зеркалом',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686700',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Бежевая кровать на ножках',
    fileStem: 'salon-krovat-bezhevaya',
    width: 721,
    height: 1280,
    alt: 'Бежевая кровать на ножках с широким мягким изголовьем',
    caption: 'Экспозиция салона · бежевая кровать на ножках',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688669',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Спальня с прикроватной тумбой',
    fileStem: 'salon-spalnya-s-tumbami',
    width: 721,
    height: 1280,
    alt: 'Кровать с двухцветным изголовьем среди серо-белых тумб и комодов',
    caption: 'Экспозиция салона · спальный гарнитур с тумбой и комодом',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688670',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Тёмное дерево',
    fileStem: 'salon-krovat-derevyannaya',
    width: 1080,
    height: 1440,
    alt: 'Кровать тёмного древесного оттенка с перекрестиями на изголовье',
    caption: 'Экспозиция салона · кровать тёмного древесного оттенка',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217686705',
    approvedForDemo: true,
  },
  {
    room: 'storage', title: 'Шкафы под бетон',
    fileStem: 'salon-shkafy-pod-beton',
    width: 721,
    height: 1280,
    alt: 'Два серых шкафа с отделкой под бетон и чёрными вертикальными полосами',
    caption: 'Экспозиция салона · шкафы с отделкой под бетон',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560217688668',
    approvedForDemo: true,
  },
  {
    room: 'bedroom', title: 'Зелёное изголовье',
    fileStem: 'salon-krovat-zelenaya',
    width: 1080,
    height: 1918,
    alt: 'Кровать с зелёным мягким изголовьем и вертикальной прострочкой',
    caption: 'Экспозиция салона · кровать с зелёным изголовьем',
    source: 'https://2gis.ru/irkutsk/gallery/firm/70000001044959993/photoId/30258560254629406',
    approvedForDemo: true,
  },
]

const imageUrls = import.meta.glob<string>('./approved/*.webp', {eager: true, query: '?url', import: 'default'})

function byFilename(images: Record<string, string>) {
  return Object.fromEntries(Object.entries(images).map(([path, url]) => [path.split('/').pop()!, url]))
}
const thumbnailWidths = [480, 864]

function photos(images: Record<string, string>) {
  return approvedPhotos.flatMap(photo => {
    if (!photo.approvedForDemo || !photo.alt.trim() || !photo.caption.trim() || !photo.source.trim()) return []
    const widths = [...thumbnailWidths.filter(width => width < photo.width), photo.width]
    const variants = widths.flatMap(width => {
      const url = images[`${photo.fileStem}-${width}.webp`]
      return url ? [{url, width}] : []
    })
    const fallback = variants.at(-1)
    if (!fallback) return []
    return [{
      ...photo,
      src: fallback.url,
      srcset: variants.map(({url, width}) => `${url} ${width}w`).join(', '),
    }]
  })
}

function setPhoto(image: HTMLImageElement, photo: ReturnType<typeof photos>[number], sizes: string) {
  image.alt = photo.alt
  image.width = photo.width
  image.height = photo.height
  image.sizes = sizes
  image.srcset = photo.srcset
  image.src = photo.src
}

export function mountCompanyGallery(root: HTMLElement) {
  if (location.protocol === 'file:') {
    void import('./approved/offline-photos').then(({offlinePhotos}) => renderGallery(root, offlinePhotos))
    return
  }
  renderGallery(root, imageUrls)
}

function renderGallery(root: HTMLElement, images: Record<string, string>) {
  const assets = photos(byFilename(images))
  if (!assets.length) return

  // Only a locally cleared photo can occupy this slot; file: uses the same source embedded.
  const cover = assets.find(photo => photo.fileStem === 'salon-fasady')
  if (cover) {
    const img = document.createElement('img')
    img.fetchPriority = 'high'
    setPhoto(img, cover, '(max-width: 1800px) 100vw, 1800px')
    root.querySelector('[data-cover-photo]')!.append(img)
  }

  const host = root.querySelector<HTMLElement>('#works')!
  host.innerHTML = `
    <div class="gs-album-head"><div><p class="gs-kicker">Экспозиция</p><h2 class="gs-display" id="gs-gallery-title">Мебель <em>в салоне.</em></h2></div>
    <p>Посмотрите, как выглядят фасады, обивка и фурнитура на выставочных образцах.</p></div>
    <div class="gs-album-bar"><div class="gs-filters" role="group" aria-label="Разделы экспозиции"></div>
      <div class="gs-album-arrows" aria-label="Прокрутка фотографий">
        <button type="button" data-shift="-1" aria-controls="gs-gallery-grid" aria-label="Прокрутить фотографии назад">‹</button><button type="button" data-shift="1" aria-controls="gs-gallery-grid" aria-label="Прокрутить фотографии вперёд">›</button>
      </div>
    </div>
    <div class="gs-native-grid" id="gs-gallery-grid" aria-label="Фотографии выбранного раздела"></div>
    <p class="gs-sr-only" role="status" data-album-status></p>
    <dialog class="gs-native-dialog" aria-label="Просмотр фотографии">
      <div class="gs-light-head"><span data-room-label></span><button class="gs-native-close" type="button" aria-label="Закрыть фотографию">×</button></div>
      <figure><img alt=""><figcaption><span aria-live="polite"></span><a class="gs-inline" target="_blank" rel="noopener noreferrer">Фото в 2ГИС</a></figcaption></figure>
      <div class="gs-native-tools"><button type="button" data-prev>Предыдущее фото</button><button type="button" data-next>Следующее фото</button></div>
    </dialog>`
  const filters = host.querySelector<HTMLElement>('.gs-filters')!
  const grid = host.querySelector<HTMLElement>('.gs-native-grid')!
  const arrows = [...host.querySelectorAll<HTMLButtonElement>('[data-shift]')]
  const dialog = host.querySelector<HTMLDialogElement>('dialog')!
  const full = dialog.querySelector<HTMLImageElement>('img')!
  const caption = dialog.querySelector('figcaption span')!
  const source = dialog.querySelector<HTMLAnchorElement>('figcaption a')!
  const counter = host.querySelector<HTMLElement>('[data-album-status]')!
  let active: Room = 'kitchen'
  let selected = assets.filter(photo => photo.room === active)
  let index = 0

  function select(photoIndex: number) {
    index = (photoIndex + selected.length) % selected.length
    const photo = selected[index]
    setPhoto(full, photo, `min(calc(94vw - 32px), 828px, ${64 * photo.width / photo.height}dvh)`)
    caption.textContent = photo.title
    dialog.querySelector('[data-room-label]')!.textContent = `${sections[active]} · ${index + 1} из ${selected.length}`
    source.href = photo.source
  }

  function createTile(photo: (typeof assets)[number], photoIndex: number) {
    const tile = document.createElement('button')
    const media = document.createElement('div')
    const image = document.createElement('img')
    const label = document.createElement('span')
    tile.type = 'button'
    tile.dataset.photo = photo.fileStem
    tile.setAttribute('aria-haspopup', 'dialog')
    tile.setAttribute('aria-label', 'Открыть фото: ' + photo.title)
    image.loading = 'lazy'
    image.decoding = 'async'
    setPhoto(image, photo, '(max-width: 560px) 65vw, (max-width: 860px) 41vw, (max-width: 1640px) 28vw, 450px')
    media.className = 'gs-tile-media'
    label.textContent = photo.title
    media.append(image)
    tile.append(media, label)
    tile.addEventListener('click', () => { select(photoIndex); dialog.showModal() })
    return tile
  }

  function syncScroll() {
    arrows[0].disabled = grid.scrollLeft <= 2
    arrows[1].disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2
  }
  function showRoom(room: Room) {
    active = room
    // Put the cover last so the next photo the visitor sees is a different kitchen.
    selected = assets.filter(photo => photo.room === room).sort((a,b) =>
      Number(a.fileStem === 'salon-fasady') - Number(b.fileStem === 'salon-fasady'))
    grid.replaceChildren(...selected.map(createTile))
    grid.scrollTo({left: 0, behavior:'instant'})
    filters.querySelectorAll('button').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.room === room)))
    counter.textContent = `${sections[room]}: ${selected.length} фото`
    syncScroll()
  }
  for(const [key,name] of Object.entries(sections)) {
    const button = document.createElement('button')
    button.className = 'gs-category'
    button.type = 'button'
    button.dataset.room = key
    button.setAttribute('aria-controls','gs-gallery-grid')
    button.textContent = name
    button.addEventListener('click',()=>showRoom(key as Room))
    filters.append(button)
  }
  showRoom(active)
  grid.addEventListener('scroll',syncScroll,{passive:true})
  new ResizeObserver(syncScroll).observe(grid)
  for(const arrow of arrows) arrow.addEventListener('click',()=>{
    const first = grid.children[0] as HTMLElement
    const second = grid.children[1] as HTMLElement
    if(!second) return
    const step = second.offsetLeft-first.offsetLeft
    grid.scrollBy({left: Number(arrow.dataset.shift)*step,behavior: matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  })

  dialog.querySelector('.gs-native-close')!.addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() })
  dialog.querySelector('[data-prev]')!.addEventListener('click', () => select(index - 1))
  dialog.querySelector('[data-next]')!.addEventListener('click', () => select(index + 1))
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); select(index - 1) }
    if (event.key === 'ArrowRight') { event.preventDefault(); select(index + 1) }
  })
}
