<template>
  <!-- Inline: label (+ description) left, switch right. Used in option lists. -->
  <div v-if="inline" class="flex items-center justify-between gap-4">
    <div class="space-y-1">
      <label
        :for="inputId"
        class="block cursor-pointer text-sm font-medium leading-none text-gray-950"
      >
        {{ label }}
      </label>
      <p v-if="description" class="text-xs text-gray-500">
        {{ description }}
      </p>
    </div>
    <SwitchControl :id="inputId" v-model="checkboxValue" />
  </div>

  <!-- Stacked: label above, aligned with other form fields. -->
  <div v-else class="flex flex-col">
    <FormLabel v-if="label" :label-for="inputId">{{ label }}</FormLabel>
    <div class="flex h-10 items-center">
      <SwitchControl :id="inputId" v-model="checkboxValue" />
    </div>
  </div>
</template>

<script>
import { h } from "vue";
import FormLabel from "./FormLabel.vue";

let uid = 0;

// shadcn-style switch: 44×24 track, 20px knob inside a 2px inset.
const SwitchControl = {
  props: ["id", "modelValue"],
  emits: ["update:modelValue"],
  setup(props, { emit }) {
    return () =>
      h(
        "button",
        {
          id: props.id,
          type: "button",
          role: "switch",
          "aria-checked": props.modelValue ? "true" : "false",
          class: [
            "inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent ring-offset-white transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            props.modelValue ? "bg-gray-900" : "bg-gray-200",
          ],
          onClick: () => emit("update:modelValue", !props.modelValue),
        },
        [
          h("span", {
            class: [
              "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-xs ring-0 transition-transform",
              props.modelValue ? "translate-x-5" : "translate-x-0",
            ],
          }),
        ],
      );
  },
};

export default {
  components: { FormLabel, SwitchControl },
  props: {
    modelValue: { type: [Boolean, Number, String], default: false },
    label: { type: String, default: "" },
    description: { type: String, default: "" },
    id: { type: String, default: null },
    inline: { type: Boolean, default: false },
  },
  emits: ["update:modelValue"],
  data() {
    return { fallbackId: `switch-${++uid}` };
  },
  computed: {
    inputId() {
      return this.id || this.fallbackId;
    },
    checkboxValue: {
      get() {
        return !!this.modelValue;
      },
      set(value) {
        this.$emit("update:modelValue", value);
      },
    },
  },
};
</script>
