'use client';

import { Icon } from '@iconify/react';
import { useLayoutEffect, useRef, useState } from 'react';

import { HERO_RESUME, HERO_TREE } from './landing-content';

type LinkId = (typeof HERO_RESUME.project.bullets)[number]['linkId'];

const LINK_IDS = HERO_RESUME.project.bullets.map((bullet) => bullet.linkId);

const TREE_INDENT_CLASS = [
  'pl-0',
  'pl-[1.1rem]',
  'pl-[2.2rem]',
  'pl-[3.3rem]',
  'pl-[4.4rem]',
];

// offsetLeft/offsetTop ignore transforms, so the entrance animation's offsets never skew the lines.
function getOffsetWithin({
  element,
  root,
}: {
  element: HTMLElement;
  root: HTMLElement;
}) {
  let left = 0;
  let top = 0;
  let current: HTMLElement | null = element;

  while (current && current !== root) {
    left += current.offsetLeft;
    top += current.offsetTop;
    current = current.offsetParent as HTMLElement | null;
  }

  return { left, top };
}

function drawLinks(root: HTMLElement) {
  for (const linkId of LINK_IDS) {
    const file = root.querySelector<HTMLElement>(`[data-file-link="${linkId}"]`);
    const bullet = root.querySelector<HTMLElement>(
      `[data-bullet-link="${linkId}"]`,
    );
    const path = root.querySelector<SVGPathElement>(
      `[data-link-path="${linkId}"]`,
    );

    if (!file || !bullet || !path) continue;

    const fileOffset = getOffsetWithin({ element: file, root });
    const bulletOffset = getOffsetWithin({ element: bullet, root });
    const lineHeight = parseFloat(getComputedStyle(bullet).lineHeight) || 20;

    const startX = fileOffset.left + file.offsetWidth + 8;
    const startY = fileOffset.top + file.offsetHeight / 2;
    const endX = bulletOffset.left - 14;
    const endY = bulletOffset.top + lineHeight / 2;
    const bend = (endX - startX) * 0.5;

    path.setAttribute(
      'd',
      `M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`,
    );
  }
}

/**
 * Renders the hero illustration: a sample repository tree, the resume cut
 * from it, and chalk lines from three files to the bullets written from them.
 * Hovering a linked file or bullet highlights the pair; Hero animates its entrance.
 */
export function HeroPatternSheet() {
  const rootRef = useRef<HTMLElement>(null);
  const [activeLink, setActiveLink] = useState<LinkId | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    drawLinks(root);
    const observer = new ResizeObserver(() => drawLinks(root));
    observer.observe(root);
    void document.fonts.ready.then(() => drawLinks(root));

    return () => observer.disconnect();
  }, []);

  const isDimmed = (linkId?: LinkId) =>
    activeLink !== null && linkId !== activeLink;

  const getHoverProps = (linkId?: LinkId) =>
    linkId
      ? {
          onPointerEnter: (event: React.PointerEvent) => {
            if (event.pointerType === 'mouse') setActiveLink(linkId);
          },
          onPointerLeave: () => setActiveLink(null),
        }
      : {};

  return (
    <figure
      ref={rootRef}
      data-reveal
      data-hero="visual"
      className="relative"
    >
      <div
        aria-hidden="true"
        className="grid gap-12 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16"
      >
        <ul className="self-center font-landing-mono text-[0.8125rem] leading-[1.95] text-landing-ink">
          {HERO_TREE.map((row) => (
            <li
              key={`${row.depth}-${row.label}`}
              data-hero="tree-row"
              className={`${TREE_INDENT_CLASS[row.depth]} ${row.hideOnSmall ? 'hidden md:block' : ''} transition-opacity duration-200 ${isDimmed(row.linkId) ? 'opacity-30' : ''}`}
            >
              <span
                data-file-link={row.linkId}
                className={`-mx-1 rounded-sm px-1 transition-colors duration-200 ${row.isDirectory ? 'text-landing-ink-muted' : ''} ${row.linkId && activeLink === row.linkId ? 'bg-landing-mark/10 text-landing-mark' : ''}`}
                {...getHoverProps(row.linkId)}
              >
                {row.label}
              </span>
            </li>
          ))}
        </ul>

        <div className="relative mx-3 md:mx-0">
          <span
            data-cut="top"
            className="landing-dash-x absolute -top-3 -right-3 -left-3 h-[1.5px] origin-left"
          />
          <span
            data-cut="right"
            className="landing-dash-y absolute -top-3 -right-3 -bottom-3 w-[1.5px] origin-top"
          />
          <span
            data-cut="bottom"
            className="landing-dash-x absolute -right-3 -bottom-3 -left-3 h-[1.5px] origin-right"
          />
          <span
            data-cut="left"
            className="landing-dash-y absolute -top-3 -bottom-3 -left-3 w-[1.5px] origin-bottom"
          />
          <span
            data-hero="cut-mark"
            className="absolute -top-[1.3rem] left-1 bg-landing-paper px-0.5 text-landing-ink-muted"
          >
            <Icon icon="lucide:scissors" className="size-4" />
          </span>
          <span
            data-hero="cut-mark"
            className="absolute top-[30%] -left-[1.1rem] h-[1.5px] w-3 bg-landing-ink-muted"
          />
          <span
            data-hero="cut-mark"
            className="absolute top-[70%] -right-[1.1rem] h-[1.5px] w-3 bg-landing-ink-muted"
          />

          <div
            data-hero="sheet"
            className="relative border border-landing-rule bg-landing-sheet p-5 text-[0.8125rem] leading-[1.55] text-landing-ink sm:p-6"
          >
            <div
              data-hero="sheet-row"
              className="flex flex-wrap items-baseline gap-x-4 gap-y-1"
            >
              <p className="text-base font-semibold">{HERO_RESUME.name}</p>
              <p className="flex gap-3 text-landing-ink-muted">
                {HERO_RESUME.contact.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            </div>
            <p
              data-hero="sheet-row"
              className="mt-3 text-[1.0625rem] leading-snug font-bold"
            >
              {HERO_RESUME.headline}
            </p>
            <p data-hero="sheet-row" className="mt-2 text-landing-ink-muted">
              {HERO_RESUME.summary}
            </p>

            <div data-hero="sheet-row" className="mt-4">
              <p className="font-semibold">Skills</p>
              <ul className="mt-1">
                {HERO_RESUME.skills.map((skill) => (
                  <li key={skill.group}>
                    <span className="font-medium">{skill.group}:</span>{' '}
                    <span className="text-landing-ink-muted">{skill.items}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4">
              <p data-hero="sheet-row" className="font-semibold">
                Projects
              </p>
              <p data-hero="sheet-row" className="mt-1">
                <span className="font-medium">{HERO_RESUME.project.name}</span>{' '}
                <span className="text-landing-ink-muted">
                  {HERO_RESUME.project.description}
                </span>
              </p>
              <p data-hero="sheet-row" className="text-landing-ink-muted">
                {HERO_RESUME.project.tech}
              </p>
              <ul className="mt-1.5 flex list-disc flex-col gap-1 pl-4 marker:text-landing-ink-muted">
                {HERO_RESUME.project.bullets.map((bullet) => (
                  <li
                    key={bullet.linkId}
                    data-hero="sheet-row"
                    data-bullet-link={bullet.linkId}
                    className={`transition-opacity duration-200 ${isDimmed(bullet.linkId) ? 'opacity-30' : ''}`}
                    {...getHoverProps(bullet.linkId)}
                  >
                    {bullet.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-full overflow-visible md:block"
      >
        {LINK_IDS.map((linkId) => (
          <path
            key={linkId}
            data-hero="link-path"
            data-link-path={linkId}
            fill="none"
            stroke="var(--landing-mark)"
            strokeLinecap="round"
            strokeWidth={activeLink === linkId ? 2.25 : 1.5}
            className={`transition-opacity duration-200 ${isDimmed(linkId) ? 'opacity-25' : ''}`}
          />
        ))}
      </svg>

      <figcaption className="mt-8 text-sm text-landing-ink-muted">
        A sample repository, and the kind of resume TailorCV writes from it.
        <span className="sr-only">
          {' '}
          The resume’s headline reads “{HERO_RESUME.headline}”, and lines
          connect three files in the repository to the three project bullets
          written from them.
        </span>
      </figcaption>
    </figure>
  );
}
