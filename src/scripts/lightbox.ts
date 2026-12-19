type Photo = {
  type: 'image';
  src: string;
  alt: string;
  width: number;
  height: number;
};
type Reel = { type: 'instagram'; url: string };
type Gallery = { title: string; poster: Photo; items: (Photo | Reel)[] };

const dialog = document.querySelector<HTMLDialogElement>('.lightbox');
const triggers = Array.from(
  document.querySelectorAll<HTMLButtonElement>('[data-lightbox-open]'),
);
const data = document.querySelector('#media-galleries');
if (dialog && triggers.length && data) {
  const galleries: Gallery[] = JSON.parse(data.textContent!);
  const image = dialog.querySelector<HTMLImageElement>('.lightbox-image')!;
  const title = dialog.querySelector<HTMLElement>('#lightbox-title')!;
  const count = dialog.querySelector<HTMLElement>('.lightbox-count')!;
  const close = dialog.querySelector<HTMLButtonElement>('.lightbox-close')!;
  const previous =
    dialog.querySelector<HTMLButtonElement>('.lightbox-previous')!;
  const next = dialog.querySelector<HTMLButtonElement>('.lightbox-next')!;
  const play = dialog.querySelector<HTMLButtonElement>('.lightbox-play')!;
  const reelHost = dialog.querySelector<HTMLElement>('.lightbox-reel')!;
  const reelLink = dialog.querySelector<HTMLAnchorElement>(
    '.lightbox-reel-link',
  )!;
  let gallery: Gallery;
  let current = 0;
  let opener: HTMLButtonElement | undefined;
  const unloadReel = () => {
    reelHost.replaceChildren();
    reelHost.hidden = true;
  };
  const show = (index: number) => {
    unloadReel();
    current = (index + gallery.items.length) % gallery.items.length;
    const item = gallery.items[current];
    const photo = item.type === 'image' ? item : gallery.poster;
    image.src = photo.src;
    image.alt = photo.alt;
    image.width = photo.width;
    image.height = photo.height;
    image.hidden = false;
    dialog.style.setProperty('--source-width', `${photo.width}px`);
    dialog.style.setProperty('--source-height', `${photo.height}px`);
    dialog.dataset.mediaType = item.type;
    play.hidden = item.type !== 'instagram';
    reelLink.hidden = item.type !== 'instagram';
    if (item.type === 'instagram') reelLink.href = item.url;
    title.textContent = `${gallery.title}${item.type === 'instagram' ? ' — Reel' : ''}`;
    count.textContent = `${current + 1} / ${gallery.items.length}`;
    previous.disabled = next.disabled = gallery.items.length === 1;
  };
  triggers.forEach((trigger) =>
    trigger.addEventListener('click', () => {
      opener = trigger;
      gallery = galleries[Number(trigger.dataset.galleryIndex)];
      show(0);
      dialog.showModal();
      document.body.classList.add('lightbox-open');
      close.focus();
    }),
  );
  play.addEventListener('click', () => {
    const item = gallery.items[current];
    if (item.type !== 'instagram') return;
    const iframe = document.createElement('iframe');
    iframe.src = `${item.url}embed/`;
    iframe.title = 'Instagram reel';
    iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'no-referrer';
    reelHost.append(iframe);
    reelHost.hidden = false;
    image.hidden = play.hidden = true;
    iframe.focus();
  });
  close.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
    if (event.key === 'Tab') {
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], iframe',
        ),
      ).filter((element) => element.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1)!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  dialog.addEventListener('close', () => {
    unloadReel();
    document.body.classList.remove('lightbox-open');
    opener?.focus();
  });
}
