<template>
  <div class="flex w-full flex-col gap-1.5">
    <FormLabel v-if="label" :labelFor="id">{{ label }}</FormLabel>
    <div
      class="flex h-10 w-full items-center overflow-hidden rounded-md border bg-white text-sm ring-offset-white focus-within:ring-2 focus-within:ring-gray-950 focus-within:ring-offset-2"
      :class="hasErrors ? 'border-red-500' : 'border-gray-200'"
      @click="$refs.input.focus()"
    >
      <span
        class="flex h-full max-w-[50%] shrink-0 select-none items-center truncate border-r border-gray-200 bg-gray-50 px-3 text-gray-500"
        :title="prefix"
      >
        {{ displayPrefix }}
      </span>
      <input
        :id="id"
        ref="input"
        type="text"
        autocomplete="off"
        spellcheck="false"
        class="h-full min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-hidden focus:ring-0"
        :placeholder="placeholder"
        :value="modelValue"
        @input="$emit('update:modelValue', $event.target.value)"
        @blur="normalize"
      />
    </div>
    <div v-if="hasErrors" class="text-xs text-red-500">
      {{ Array.isArray(errors) ? errors.join(" ") : errors }}
    </div>
    <div
      v-else-if="isChanged"
      class="flex items-start gap-1.5 text-xs text-gray-500"
    >
      <font-awesome-icon
        :icon="icons.faTriangleExclamation"
        class="mt-0.5 h-3 w-3 shrink-0 text-gray-400"
      />
      <span>
        {{ $t("dashboard.slugChangedWarning") }}
        <button
          type="button"
          class="font-medium text-gray-900 underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 rounded-md"
          @click="reset"
        >
          {{ $t("dashboard.reset") }}
        </button>
      </span>
    </div>
  </div>
</template>

<script>
import FormLabel from "./FormLabel.vue";
import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";

export default {
  components: {
    FormLabel,
  },
  emits: ["update:modelValue"],
  props: {
    modelValue: {
      type: String,
      default: "",
    },
    // The value that is currently saved. When set and the field differs from
    // it, a hint warns that old links will stop working.
    savedValue: {
      type: String,
      default: null,
    },
    errors: {
      type: [Array, String],
      default: null,
    },
    prefix: {
      type: String,
      default: "",
    },
    label: {
      type: String,
      default: "",
    },
    id: {
      type: String,
      default: "slug",
    },
    placeholder: {
      type: String,
      default: "",
    },
  },
  data() {
    return {
      icons: { faTriangleExclamation },
    };
  },
  computed: {
    displayPrefix() {
      return this.prefix.replace(/^https?:\/\//, "");
    },
    hasErrors() {
      return Array.isArray(this.errors)
        ? this.errors.length > 0
        : !!this.errors;
    },
    isChanged() {
      if (this.savedValue === null) return false;
      return (this.modelValue || "") !== (this.savedValue || "");
    },
  },
  methods: {
    normalize() {
      const value = (this.modelValue || "")
        .trim()
        .replace(/\s+/g, "-")
        .replace(/^\/+|\/+$/g, "");
      if (value !== this.modelValue) {
        this.$emit("update:modelValue", value);
      }
    },
    reset() {
      this.$emit("update:modelValue", this.savedValue || "");
    },
  },
};
</script>
