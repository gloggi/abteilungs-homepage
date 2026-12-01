<template>
  <div
    class="w-full"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
  >
    <label
      :class="[
        'relative flex w-full flex-col items-center justify-center rounded-md border border-dashed bg-white px-6 py-10 text-center transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-gray-950 has-[:focus-visible]:ring-offset-2',
        disabled
          ? 'cursor-not-allowed border-gray-200 opacity-50'
          : isDragging
            ? 'cursor-copy border-gray-900 bg-gray-50'
            : 'cursor-pointer border-gray-300 hover:border-gray-400 hover:bg-gray-50',
      ]"
    >
      <input
        ref="input"
        type="file"
        class="sr-only"
        :multiple="multiple"
        :accept="accept || undefined"
        :disabled="disabled"
        @change="onSelect"
      />

      <div
        class="mb-4 flex size-12 items-center justify-center rounded-full bg-gray-100 ring-8 ring-gray-50"
      >
        <font-awesome-icon
          :icon="isDragging ? icons.faArrowDown : icons.faFileCirclePlus"
          class="text-xl text-gray-500"
        />
      </div>

      <p class="text-sm font-semibold text-gray-900">
        {{
          isDragging
            ? $t("dashboard.upload.dropHere")
            : $t("dashboard.uploadFile")
        }}
      </p>
      <p class="mt-1 text-xs text-gray-500">
        {{ $t("dashboard.dragAndDrop") }}
      </p>
      <p v-if="hint" class="mt-2 text-xs text-gray-500">{{ hint }}</p>
    </label>
  </div>
</template>

<script>
import {
  faArrowDown,
  faFileCirclePlus,
} from "@fortawesome/free-solid-svg-icons";

export default {
  emits: ["droppedFile"],
  props: {
    multiple: { type: Boolean, default: true },
    accept: { type: String, default: "" },
    disabled: { type: Boolean, default: false },
    hint: { type: String, default: "" },
  },
  data() {
    return {
      dragDepth: 0,
      icons: { faArrowDown, faFileCirclePlus },
    };
  },
  computed: {
    isDragging() {
      return this.dragDepth > 0 && !this.disabled;
    },
  },
  methods: {
    isFileDrag(e) {
      return Array.from(e.dataTransfer?.types || []).includes("Files");
    },
    onDragEnter(e) {
      if (!this.isFileDrag(e)) return;
      this.dragDepth++;
    },
    onDragOver(e) {
      if (!this.isFileDrag(e)) return;
      e.dataTransfer.dropEffect = this.disabled ? "none" : "copy";
    },
    onDragLeave(e) {
      if (!this.isFileDrag(e)) return;
      this.dragDepth = Math.max(0, this.dragDepth - 1);
    },
    onDrop(e) {
      this.dragDepth = 0;
      if (this.disabled) return;
      this.emitFiles(e.dataTransfer?.files);
    },
    onSelect(e) {
      this.emitFiles(e.target.files);
      e.target.value = "";
    },
    emitFiles(fileList) {
      let files = Array.from(fileList || []);
      if (!this.multiple) files = files.slice(0, 1);
      files.forEach((file) => this.$emit("droppedFile", file));
    },
  },
};
</script>
