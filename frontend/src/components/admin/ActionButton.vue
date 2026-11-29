<template>
  <div
    class="relative inline-flex"
    @mouseenter="showTooltip"
    @mouseleave="hideTooltip"
    @focusin="showTooltip"
    @focusout="hideTooltip"
  >
    <Transition
      enter-active-class="transition ease-out duration-150"
      leave-active-class="transition ease-in duration-75"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="showTT && toolTipText"
        role="tooltip"
        class="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 flex -translate-x-1/2 flex-col items-center"
      >
        <div
          class="whitespace-nowrap rounded-md bg-gray-900 px-3 py-1.5 text-xs text-white shadow-lg"
        >
          {{ toolTipText }}
        </div>
        <div
          class="h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-gray-900"
        ></div>
      </div>
    </Transition>
    <ButtonComponent
      v-bind="$attrs"
      :variant="variant"
      :size="size"
      :to="to"
      :aria-label="toolTipText || undefined"
    >
      <slot></slot>
    </ButtonComponent>
  </div>
</template>

<script>
import ButtonComponent from "./ButtonComponent.vue";

/*
 * Icon-only button with a tooltip. The tooltip text doubles as aria-label,
 * so `toolTipText` is required for every icon-only action.
 * All other props/attrs (disabled, loading, pressed, @click, …) are passed
 * through to ButtonComponent.
 */
export default {
  components: {
    ButtonComponent,
  },
  inheritAttrs: false,
  props: {
    variant: {
      type: String,
      default: "outline",
    },
    size: {
      type: String,
      default: "icon",
    },
    to: {
      type: [String, Object],
      default: null,
    },
    toolTipText: {
      type: String,
      default: "",
    },
  },
  data() {
    return {
      showTT: false,
      timeout: undefined,
    };
  },
  methods: {
    showTooltip() {
      if (this.timeout) {
        return;
      }
      this.timeout = setTimeout(() => {
        this.showTT = true;
      }, 400);
    },
    hideTooltip() {
      clearTimeout(this.timeout);
      this.timeout = undefined;
      this.showTT = false;
    },
  },
  beforeUnmount() {
    clearTimeout(this.timeout);
  },
};
</script>
