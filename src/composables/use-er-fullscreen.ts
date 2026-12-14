import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

export interface ErFullscreenOptions {
  /** 全屏壳是否处于激活状态（编辑全屏或只读查看全屏）。 */
  active: () => boolean;
  /** 激活状态下按下 ESC 时触发。 */
  onEscape?: () => void;
}

/** 全屏壳的 body 滚动锁、焦点进入/Tab 循环、ESC 退出与恢复。 */
export function useErFullscreen(options: ErFullscreenOptions) {
  const rootRef = ref<HTMLElement | null>(null);

  let previousOverflow: string | null = null;
  let previousFocus: HTMLElement | null = null;
  let focusBeforeLock: HTMLElement | null = null;

  const isBrowser = (): boolean => typeof document !== 'undefined';
  const isActive = (): boolean => isBrowser() && options.active();

  function focusRoot() {
    nextTick(() => {
      rootRef.value?.focus();
    });
  }

  function lock() {
    if (!isBrowser() || previousOverflow !== null) return;
    previousOverflow = document.body.style.overflow;
    previousFocus =
      focusBeforeLock ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    focusBeforeLock = null;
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

  // 外壳会被 Teleport 移动，移动瞬间焦点可能掉到 body；
  // 在渲染前记录焦点，退出全屏后才能准确还给触发元素。
  watch(
    options.active,
    (active) => {
      if (!active || !isBrowser()) return;
      focusBeforeLock =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    },
    { flush: 'pre' },
  );

  watch(options.active, sync, { immediate: true, flush: 'post' });
  onBeforeUnmount(unlock);

  /** 全屏不依赖焦点，ESC 在 window 上监听。 */
  function onWindowKeydown(event: KeyboardEvent) {
    if (!isActive() || event.key !== 'Escape') return;
    options.onEscape?.();
  }

  onMounted(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', onWindowKeydown);
  });

  onBeforeUnmount(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', onWindowKeydown);
  });

  function onKeydown(event: KeyboardEvent) {
    if (!isActive() || event.key !== 'Tab') return;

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
