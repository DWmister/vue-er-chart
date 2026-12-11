import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

export interface ErFullscreenOptions {
  editable: () => boolean;
}

/** 编辑全屏壳的 body 滚动锁、焦点进入/Tab 循环与恢复。 */
export function useErFullscreen(options: ErFullscreenOptions) {
  const rootRef = ref<HTMLElement | null>(null);

  let previousOverflow: string | null = null;
  let previousFocus: HTMLElement | null = null;

  const isBrowser = (): boolean => typeof document !== 'undefined';
  const isEditable = (): boolean => isBrowser() && options.editable();

  function focusRoot() {
    nextTick(() => {
      rootRef.value?.focus();
    });
  }

  function lock() {
    if (!isBrowser() || previousOverflow !== null) return;
    previousOverflow = document.body.style.overflow;
    previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    document.body.style.overflow = 'hidden';
    focusRoot();
  }

  function unlock() {
    if (!isBrowser() || previousOverflow === null) return;
    document.body.style.overflow = previousOverflow;
    previousOverflow = null;

    const target = previousFocus;
    previousFocus = null;
    nextTick(() => {
      if (target && target.isConnected) target.focus();
    });
  }

  function sync(active: boolean) {
    if (active) lock();
    else unlock();
  }

  watch(options.editable, sync, { immediate: true, flush: 'post' });
  onBeforeUnmount(unlock);

  function onKeydown(event: KeyboardEvent) {
    if (!isEditable() || event.key !== 'Tab') return;

    const root = rootRef.value;
    if (!root) return;

    const focusable = Array.from(
      root.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.offsetParent !== null);

    if (focusable.length === 0) {
      event.preventDefault();
      root.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (!first || !last) return;

    if (event.shiftKey && (active === first || active === root)) {
      event.preventDefault();
      last.focus();
      return;
    }

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return {
    rootRef,
    onKeydown,
    lock,
    unlock,
  };
}
