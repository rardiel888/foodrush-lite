<script setup>
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 20 } })
const paths = {
  bag: 'M4 7h16l1 14H3L4 7Zm4 2V6a4 4 0 1 1 8 0v3',
  user: 'M20 21a8 8 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  check: 'm4 12 5 5L20 6',
  refresh: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  ticket: 'M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2V2Zm4 6h6m-6 4h6m-6 4h3',
  menu: 'M2 18h20M4 15a8 8 0 0 1 16 0ZM12 7V4M10 4h4',
  settings:
    'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  external: 'M14 4h6v6M20 4l-9 9M9 5H4v15h15v-5',
  edit: 'm4 15 12-12 5 5L9 20l-6 1 1-6ZM14 5l5 5',
  sort: 'M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c6 5 6 15 0 20-6-5-6-15 0-20Z',
  logout: 'M11 3H4v18h7M9 12h12m-5-5 5 5-5 5',
}
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <path :d="paths[name]" />
  </svg>
</template>
