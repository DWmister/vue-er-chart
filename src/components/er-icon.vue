<script setup lang="ts">
defineOptions({ name: 'ErIcon' });

type ErIconName =
  | 'plus'
  | 'minus'
  | 'fit'
  | 'link'
  | 'exit'
  | 'close'
  | 'fullscreen'
  | 'fullscreen-exit'
  | 'pencil';

const props = defineProps<{
  name: ErIconName;
}>();

const icons: Record<ErIconName, string[]> = {
  plus: ['M8 3.25v9.5M3.25 8h9.5'],
  minus: ['M3.25 8h9.5'],
  fit: [
    'M2.5 6V3.2c0-.4.3-.7.7-.7H6M10 2.5h2.8c.4 0 .7.3.7.7V6M13.5 10v2.8c0 .4-.3.7-.7.7H10M6 13.5H3.2a.7.7 0 0 1-.7-.7V10',
    'M9.3 8a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0Z',
  ],
  link: [
    'M6.7 9.3 9.3 6.7',
    'M5.9 11.3H4.6a3.3 3.3 0 0 1 0-6.6h1.3',
    'M10.1 4.7h1.3a3.3 3.3 0 0 1 0 6.6h-1.3',
  ],
  exit: [
    'M6.5 2.5H3.8c-.7 0-1.3.6-1.3 1.3v8.4c0 .7.6 1.3 1.3 1.3h2.7',
    'M10.2 5 13.2 8l-3 3',
    'M13.2 8H6',
  ],
  close: ['m3.5 3.5 9 9M12.5 3.5l-9 9'],
  fullscreen: [
    'M6 2.5H2.5V6',
    'M10 2.5h3.5V6',
    'M13.5 10v3.5H10',
    'M6 13.5H2.5V10',
  ],
  'fullscreen-exit': [
    'M2.5 6H6V2.5',
    'M13.5 6H10V2.5',
    'M10 13.5V10h3.5',
    'M6 13.5V10H2.5',
  ],
  pencil: [
    'M10.6 2.6 13.4 5.4',
    'M3 13 3.6 10.2 10.9 2.9a1.5 1.5 0 0 1 2.2 2.2L5.8 12.4 3 13Z',
  ],
};
</script>

<template>
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path v-for="(path, index) in icons[props.name]" :key="index" :d="path" />
  </svg>
</template>
