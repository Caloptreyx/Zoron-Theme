import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Fragment, isValidElement, type ReactNode, useId, useLayoutEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router';
import { inPreviewFrame } from '../../lib/store.ts';
import { type Area, dividerLabel, holdsCurrent } from './nav.ts';
import {
  type FoldedSections,
  parseFoldedSections,
  SECTIONS_KEY,
  splitSections,
  toggleSection,
  unfoldSection,
} from './options.ts';

/**
 * The visitor's folded menu sections (`navGroups: 'collapsible'`), shared by every menu on the page and kept in this
 * browser; Studio's preview frame shares the editor's storage, so there they last only while the frame does.
 */
let folded: FoldedSections | null = null;
const listeners = new Set<() => void>();

function snapshot(): FoldedSections {
  if (folded) return folded;
  try {
    folded = inPreviewFrame ? {} : parseFoldedSections(localStorage.getItem(SECTIONS_KEY));
  } catch {
    folded = {};
  }
  return folded;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setFolded(next: FoldedSections) {
  if (next === folded) return;
  folded = next;
  if (!inPreviewFrame) {
    try {
      localStorage.setItem(SECTIONS_KEY, JSON.stringify(next));
    } catch {
      // storage blocked: the folds last until the next load
    }
  }
  for (const listener of listeners) listener();
}

/**
 * Core's menu as the side panel and the sidebar list it. With `collapsible`, each labelled section heading (core's
 * `Sidebar.Divider` with a label) is a button that folds the links up to the next one; arriving on a page in a folded
 * section opens it.
 */
export function NavMenu({ area, menu, collapsible }: { area: Area; menu: ReactNode[]; collapsible: boolean }) {
  const { pathname } = useLocation();
  const shut = useSyncExternalStore(subscribe, snapshot)[area] ?? [];
  const id = useId();
  const sections = collapsible ? splitSections(menu, dividerLabel) : [];
  const current = sections.find((section) => section.label !== null && holdsCurrent(section.items, pathname))?.label;

  // before the paint, so a page in a folded section never shows it folded
  useLayoutEffect(() => {
    if (current) setFolded(unfoldSection(snapshot(), area, current));
  }, [area, current]);

  if (!collapsible) return menu;
  return sections.map((section, index) => {
    const key = isValidElement(section.heading) ? String(section.heading.key) : `lead-${index}`;
    if (section.label === null) return <Fragment key={key}>{section.items}</Fragment>;
    const { label } = section;
    const open = !shut.includes(label);
    const body = `${id}-${index}`;
    return (
      <div key={key} className='zoron-nav-section'>
        <button
          type='button'
          className='zoron-nav-heading'
          aria-expanded={open}
          aria-controls={body}
          onClick={() => setFolded(toggleSection(snapshot(), area, label))}
        >
          <span className='truncate'>{label}</span>
          <FontAwesomeIcon icon={faChevronDown} className='zoron-nav-chevron' />
        </button>
        <div id={body} className='zoron-nav-section-body flex flex-col' hidden={!open}>
          {section.items}
        </div>
      </div>
    );
  });
}
