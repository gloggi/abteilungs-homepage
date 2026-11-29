<template>
  <component
    :is="to ? 'router-link' : 'button'"
    :to="to"
    :type="to ? undefined : type"
    :disabled="to ? undefined : isDisabled"
    :aria-busy="loading || undefined"
    :aria-pressed="pressed === null ? undefined : pressed"
    :class="[
      'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium ring-offset-white transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4!',
      variantClasses,
      sizeClasses,
    ]"
  >
    <span
      v-if="loading"
      class="absolute inset-0 flex items-center justify-center"
    >
      <font-awesome-icon :icon="icons.faSpinner" spin />
    </span>
    <span
      class="inline-flex items-center justify-center gap-2"
      :class="{ invisible: loading }"
    >
      <slot></slot>
    </span>
  </component>
</template>

<script>
import { faSpinner } from "@fortawesome/free-solid-svg-icons";

/*
 * The one button primitive of the dashboard. See DESIGN.md → "Buttons".
 * Icons inside are always 16px (forced, because Font Awesome's own CSS
 * would otherwise override Tailwind's h-* classes).
 */
const VARIANTS = {
  primary: "bg-gray-900 text-white shadow-xs hover:bg-gray-800",
  secondary: "bg-gray-100 text-gray-900 hover:bg-gray-200",
  outline:
    "border border-gray-200 bg-white text-gray-900 shadow-xs hover:bg-gray-50",
  ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
  destructive: "bg-red-600 text-white shadow-xs hover:bg-red-700",
  "destructive-ghost": "text-gray-500 hover:bg-red-50 hover:text-red-600",
  link: "text-gray-900 underline underline-offset-4 decoration-gray-300 hover:decoration-gray-900",
};

// Replaces the variant classes while `pressed` is true (no class conflicts).
const PRESSED = {
  ghost: "bg-gray-200 text-gray-900",
  outline: "border border-gray-300 bg-gray-100 text-gray-900 shadow-xs",
  secondary: "bg-gray-200 text-gray-900",
};

const SIZES = {
  sm: "h-8 px-3 text-sm",
  default: "h-10 px-4 text-sm",
  lg: "h-11 px-6 text-sm",
  "icon-sm": "size-8 text-sm",
  icon: "size-10 text-sm",
};

export default {
  name: "ButtonComponent",
  props: {
    variant: {
      type: String,
      default: "primary",
      validator: (value) => Object.keys(VARIANTS).includes(value),
    },
    size: {
      type: String,
      default: "default",
      validator: (value) => Object.keys(SIZES).includes(value),
    },
    type: {
      type: String,
      default: "button",
    },
    to: {
      type: [String, Object],
      default: null,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    // Toggle state (e.g. editor toolbar). null = not a toggle button.
    pressed: {
      type: Boolean,
      default: null,
    },
  },
  data() {
    return {
      icons: { faSpinner },
    };
  },
  computed: {
    isDisabled() {
      return this.disabled || this.loading;
    },
    variantClasses() {
      if (this.pressed && PRESSED[this.variant]) {
        return PRESSED[this.variant];
      }
      return VARIANTS[this.variant];
    },
    sizeClasses() {
      // Links are inline text: no box, and they inherit the font size.
      if (this.variant === "link") return "h-auto p-0";
      return SIZES[this.size];
    },
  },
};
</script>
