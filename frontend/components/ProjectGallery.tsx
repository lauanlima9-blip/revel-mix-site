'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Expand, X } from 'lucide-react';

type GalleryImage = {
  id: number;
  url: string;
  title?: string;
  category: 'URETANO' | 'EPOXI' | 'TECNOCIMENTO' | string;
};

type Category = 'TODOS' | 'URETANO' | 'EPOXI' | 'TECNOCIMENTO';

const categories: { value: Category; label: string }[] = [
  { value: 'TODOS', label: 'Todos os projetos' },
  { value: 'EPOXI', label: 'Epóxi' },
  { value: 'TECNOCIMENTO', label: 'Tecnocimento' },
  { value: 'URETANO', label: 'Uretano' },
];

const categoryLabel: Record<string, string> = {
  URETANO: 'Uretano',
  EPOXI: 'Epóxi',
  TECNOCIMENTO: 'Tecnocimento',
};

export default function ProjectGallery({ images }: { images: GalleryImage[] }) {
  const [category, setCategory] = useState<Category>('TODOS');
  const [showAll, setShowAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(() => new Set());
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const filteredImages = useMemo(
    () => category === 'TODOS' ? images : images.filter((image) => image.category === category),
    [category, images],
  );
  const visibleImages = showAll ? filteredImages : filteredImages.slice(0, 9);
  const activeImage = activeIndex === null ? null : filteredImages[activeIndex] ?? null;

  function changeCategory(nextCategory: Category) {
    setCategory(nextCategory);
    setShowAll(false);
    setActiveIndex(null);
  }

  function openLightbox(index: number, opener: HTMLElement) {
    openerRef.current = opener;
    setActiveIndex(index);
  }

  function closeLightbox() {
    setActiveIndex(null);
    requestAnimationFrame(() => openerRef.current?.focus());
  }

  function navigate(direction: -1 | 1) {
    setActiveIndex((current) => {
      if (current === null || filteredImages.length === 0) return current;
      return (current + direction + filteredImages.length) % filteredImages.length;
    });
  }

  useEffect(() => {
    if (activeIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigate(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigate(-1);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
    // activeIndex controls the lifetime of the modal keyboard listener.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  function markLoaded(url: string) {
    setLoadedImages((current) => {
      if (current.has(url)) return current;
      const next = new Set(current);
      next.add(url);
      return next;
    });
  }

  return (
    <section aria-label="Portfólio de revestimentos" className="mt-9">
      <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Filtrar projetos por categoria">
        {categories.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => changeCategory(item.value)}
            aria-pressed={category === item.value}
            className={`gallery-filter ${category === item.value ? 'gallery-filter-active' : ''}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filteredImages.length > 0 ? (
        <>
          <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleImages.map((image, index) => {
                const loaded = loadedImages.has(image.url);
                const label = categoryLabel[image.category] ?? image.category;
                return (
                  <motion.article
                    layout
                    key={`${image.id}-${image.url}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="gallery-card group"
                  >
                    <button
                      type="button"
                      className="gallery-card-button"
                      onClick={(event) => openLightbox(index, event.currentTarget)}
                      aria-label={`Ampliar ${image.title || `projeto ${label}`} — ${label}`}
                    >
                      <span className={`gallery-image-frame ${loaded ? 'is-loaded' : ''}`}>
                        {!loaded && <span className="gallery-skeleton" aria-hidden="true" />}
                        <img
                          src={image.url}
                          alt={image.title || `Projeto de revestimento ${label} da Revel Mix`}
                          width="1600"
                          height="1200"
                          loading="lazy"
                          decoding="async"
                          onLoad={() => markLoaded(image.url)}
                          onError={() => markLoaded(image.url)}
                          className="gallery-card-image"
                        />
                      </span>
                      <span className="gallery-card-overlay" aria-hidden="true" />
                      <span className="gallery-card-caption">
                        <span>
                          <span className="gallery-card-category">{label}</span>
                          <span className="gallery-card-title">{image.title || `Projeto ${label}`}</span>
                        </span>
                        <span className="gallery-card-action"><Expand size={17} /> Ampliar</span>
                      </span>
                    </button>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
          {filteredImages.length > 9 && (
            <div className="mt-9 flex justify-center">
              <button type="button" className="btn btn-ghost min-w-48" onClick={() => setShowAll((value) => !value)}>
                {showAll ? 'Mostrar menos' : 'Ver todos os projetos'}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="glass rounded-3xl p-10 text-center text-zinc-400">Nenhuma imagem foi encontrada nesta categoria.</div>
      )}

      <AnimatePresence>
        {activeImage && activeIndex !== null && (
          <motion.div
            className="gallery-lightbox"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => { if (event.target === event.currentTarget) closeLightbox(); }}
          >
            <div
              className="gallery-lightbox-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Visualização ampliada da imagem"
              onKeyDown={(event) => {
                if (event.key !== 'Tab') return;
                const controls = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
                const first = controls[0];
                const last = controls[controls.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }}
            >
              <div className="gallery-lightbox-toolbar">
                <button
                  type="button"
                  className="gallery-back-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    closeLightbox();
                  }}
                  aria-label="Voltar à galeria e manter os filtros selecionados"
                >
                  <ArrowLeft size={19} aria-hidden="true" />
                  <span>Voltar à galeria</span>
                </button>
                <p className="gallery-lightbox-counter" aria-live="polite">{activeIndex + 1} / {filteredImages.length}</p>
                <button ref={closeButtonRef} type="button" className="gallery-icon-button" onClick={closeLightbox} aria-label="Fechar visualização">
                  <X size={22} />
                </button>
              </div>
              <div className="gallery-lightbox-stage">
                <button type="button" className="gallery-icon-button gallery-nav-button gallery-nav-previous" onClick={() => navigate(-1)} aria-label="Imagem anterior">
                  <ArrowLeft size={23} />
                </button>
                <motion.img
                  key={activeImage.url}
                  src={activeImage.url}
                  alt={activeImage.title || `Projeto de revestimento ${categoryLabel[activeImage.category] ?? activeImage.category} da Revel Mix`}
                  initial={{ opacity: 0.5, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="gallery-lightbox-image"
                />
                <button type="button" className="gallery-icon-button gallery-nav-button gallery-nav-next" onClick={() => navigate(1)} aria-label="Próxima imagem">
                  <ArrowRight size={23} />
                </button>
              </div>
              <div className="gallery-lightbox-caption">
                <div>
                  <p className="gallery-card-category">{categoryLabel[activeImage.category] ?? activeImage.category}</p>
                  <p className="font-semibold text-white">{activeImage.title || 'Projeto Revel Mix'}</p>
                </div>
                <p className="hidden text-xs text-zinc-500 sm:block">Use ← → para navegar · Esc para fechar</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
