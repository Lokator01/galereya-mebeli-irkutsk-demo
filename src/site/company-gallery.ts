/** Native gallery for cleared photographs from this exact salon. Do not fetch a remote album or include unsourced photos. */
export type CompanyPhoto = {file:string; alt:string; caption:string; source:string; approvedForDemo:true}
export const approvedPhotos:CompanyPhoto[] = []
const images=import.meta.glob<string>('./approved/*.{webp,jpg,jpeg,png}',{eager:true,query:'?inline',import:'default'})
function photos(){return approvedPhotos.filter(p=>p.approvedForDemo&&p.alt.trim()&&p.caption.trim()&&p.source.trim()&&Object.hasOwn(images,`./approved/${p.file}`)).map(p=>({...p,src:images[`./approved/${p.file}`]}))}
export function mountCompanyGallery(root:HTMLElement){
 const assets=photos();if(!assets.length)return
 const main=root.querySelector<HTMLElement>('#gm-main')!,host=document.createElement('section');host.id='works';host.className='gs-native-gallery gs-wrap';host.setAttribute('aria-labelledby','gs-gallery-title')
 host.innerHTML='<p class="gs-kicker">Галерея Мебели · Иркутск</p><h2 class="gs-display" id="gs-gallery-title">Фотографии <em>салона.</em></h2><div class="gs-native-grid"></div><dialog class="gs-native-dialog" aria-label="Просмотр фотографий салона"><button class="gs-native-close" type="button" aria-label="Закрыть фотографию">×</button><figure><img alt=""><figcaption aria-live="polite"></figcaption></figure><div class="gs-native-tools"><button type="button" data-prev>Предыдущее фото</button><button type="button" data-next>Следующее фото</button></div></dialog>'
 main.querySelector('#catalog')!.before(host)
 const grid=host.querySelector('.gs-native-grid')!,dialog=host.querySelector<HTMLDialogElement>('dialog')!,full=dialog.querySelector<HTMLImageElement>('img')!,cap=dialog.querySelector('figcaption')!
 let index=0
 const select=(i:number)=>{index=(i+assets.length)%assets.length;const p=assets[index];full.src=p.src;full.alt=p.alt;cap.textContent=`${index+1} из ${assets.length} · ${p.caption}`}
 const show=(i:number)=>{select(i);dialog.showModal()}
 assets.forEach((p,i)=>{const tile=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');tile.type='button';img.src=p.src;img.alt=p.alt;img.loading='lazy';img.decoding='async';label.textContent=p.caption;tile.append(img,label);tile.addEventListener('click',()=>show(i));grid.append(tile)})
 dialog.querySelector('.gs-native-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.querySelector<HTMLElement>('.gs-native-tools')!.hidden=assets.length<2;dialog.querySelector('[data-prev]')!.addEventListener('click',()=>select(index-1));dialog.querySelector('[data-next]')!.addEventListener('click',()=>select(index+1));dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')select(index-1);if(e.key==='ArrowRight')select(index+1)})
 const hero=root.querySelector<HTMLElement>('.gs-cover')!,figure=document.createElement('figure'),image=document.createElement('img'),caption=document.createElement('figcaption');image.src=assets[0].src;image.alt=assets[0].alt;image.fetchPriority='high';caption.textContent=assets[0].caption;figure.className='gs-owned-hero';figure.append(image,caption);hero.replaceWith(figure)
 const action=root.querySelector<HTMLAnchorElement>('.gs-herolink')!;action.href='#works';action.textContent='Фото салона';const nav=root.querySelector<HTMLAnchorElement>('.gs-nav a[href="#catalog"]')!;nav.href='#works';nav.textContent='Фото салона';root.querySelector('[data-gs-gallery-note]')?.remove()
}
