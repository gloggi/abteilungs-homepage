<template>
  <button
    type="button"
    role="menuitem"
    :disabled="disabled"
    :class="[
      'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4! [&_svg]:shrink-0',
      destructive
        ? 'text-red-600 hover:bg-red-50'
        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900',
    ]"
  >
    <slot></slot>
  </button>
</template>

<script>
// One row in a dropdown/popover menu. See DESIGN.md → "Buttons".
export default {
  name: "DropdownMenuItem",
  props: {
    destructive: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
};
</script>
