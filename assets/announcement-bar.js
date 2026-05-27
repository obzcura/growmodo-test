import { Component } from '@theme/component';

/**
 * Announcement banner custom element that allows fading between content.
 * Based on the Slideshow component.
 *
 * @typedef {object} Refs
 * @property {HTMLElement} slideshowContainer
 * @property {HTMLElement[]} [slides]
 * @property {HTMLButtonElement} [previous]
 * @property {HTMLButtonElement} [next]
 *
 * @extends {Component<Refs>}
 */
export class AnnouncementBar extends Component {
  #current = 0;
  #storageKey = '';

  /**
   * The interval ID for automatic playback.
   * @type {number|undefined}
   */
  #interval = undefined;

  connectedCallback() {
    super.connectedCallback();

    this.#storageKey = `announcement-bar-dismissed:${this.#sectionId ?? 'global'}`;
    this.addEventListener('click', this.#handleClick);

    if (this.#isDismissed()) {
      this.#hideAnnouncementBar();
      return;
    }

    this.addEventListener('mouseenter', this.suspend);
    this.addEventListener('mouseleave', this.resume);
    document.addEventListener('visibilitychange', this.#handleVisibilityChange);

    this.play();
  }

  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
    this.removeEventListener('mouseenter', this.suspend);
    this.removeEventListener('mouseleave', this.resume);
    this.removeEventListener('click', this.#handleClick);
    this.suspend();
  }

  next() {
    this.current += 1;
  }

  previous() {
    this.current -= 1;
  }

  /**
   * Starts automatic slide playback.
   * @param {number} [interval] - The time interval in seconds between slides.
   */
  play(interval = this.autoplayInterval) {
    if (!this.autoplay) return;

    this.paused = false;

    this.#interval = setInterval(() => {
      if (this.matches(':hover') || document.hidden) return;

      this.next();
    }, interval);
  }

  /**
   * Pauses automatic slide playback.
   */
  pause() {
    this.paused = true;
    this.suspend();
  }

  get paused() {
    return this.hasAttribute('paused');
  }

  set paused(paused) {
    this.toggleAttribute('paused', paused);
  }

  /**
   * Suspends automatic slide playback.
   */
  suspend() {
    clearInterval(this.#interval);
    this.#interval = undefined;
  }

  /**
   * Resumes automatic slide playback if autoplay is enabled.
   */
  resume() {
    if (!this.autoplay || this.paused) return;

    this.pause();
    this.play();
  }

  get autoplay() {
    return Boolean(this.autoplayInterval);
  }

  get autoplayInterval() {
    const interval = this.getAttribute('autoplay');
    const value = parseInt(`${interval}`, 10);

    if (Number.isNaN(value)) return undefined;

    return value * 1000;
  }

  get current() {
    return this.#current;
  }

  set current(current) {
    this.#current = current;

    let relativeIndex = current % (this.refs.slides ?? []).length;
    if (relativeIndex < 0) {
      relativeIndex += (this.refs.slides ?? []).length;
    }

    this.refs.slides?.forEach((slide, index) => {
      slide.setAttribute('aria-hidden', `${index !== relativeIndex}`);
    });
  }

  /**
   * Pause the slideshow when the page is hidden.
   */
  #handleVisibilityChange = () => (document.hidden ? this.pause() : this.resume());

  get #sectionId() {
    return this.#section?.dataset.sectionId ?? this.#announcementBar?.dataset.sectionId;
  }

  /**
   * @returns {HTMLElement | null}
   */
  get #announcementBar() {
    return this.closest('.announcement-bar') instanceof HTMLElement ? this.closest('.announcement-bar') : null;
  }

  /**
   * @returns {HTMLElement | null}
   */
  get #section() {
    return this.closest('announcement-bar-section') instanceof HTMLElement
      ? this.closest('announcement-bar-section')
      : null;
  }

  #dismiss = () => {
    this.#persistDismissal();
    this.#hideAnnouncementBar();
  };

  /**
   * @param {MouseEvent} event
   */
  #handleClick = (event) => {
    if (!(event.target instanceof Element)) return;

    const closeButton = event.target.closest('[data-announcement-close], .announcement-bar__close');
    if (!closeButton) return;

    event.preventDefault();
    event.stopPropagation();
    this.#dismiss();
  };

  #hideAnnouncementBar() {
    this.pause();
    this.#section?.setAttribute('hidden', '');
    this.#announcementBar?.setAttribute('hidden', '');
  }

  #isDismissed() {
    return localStorage.getItem(this.#storageKey) === 'true';
  }

  #persistDismissal() {
    localStorage.setItem(this.#storageKey, 'true');
  }
}

if (!customElements.get('announcement-bar-component')) {
  customElements.define('announcement-bar-component', AnnouncementBar);
}
