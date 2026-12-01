<template>
  <Modal @close="close" :title="$t('dashboard.files')" size="5xl">
    <div class="flex flex-col space-y-4">
      <DragAndDropUpload
        :category="category"
        :extensions="extensions"
        @finished="handleUploadsFinished"
      />

      <SelectMediaGrid
        :key="gridKey"
        :extensions="extensions"
        :maxSelect="maxSelect"
        :category="category"
        :pre-selected="selected"
        @selectItems="selectItemsHandler"
      />
    </div>

    <template #footer>
      <div
        class="flex items-center justify-between gap-3 pt-4 border-t border-gray-200"
      >
        <p class="text-sm text-gray-500">
          {{ selected.length }} {{ $t("dashboard.selected") }}
        </p>
        <div class="flex items-center gap-2">
          <ButtonComponent @click="close" variant="outline">
            {{ $t("dashboard.cancel") }}
          </ButtonComponent>
          <ButtonComponent
            @click="selectAndClose"
            :disabled="selected.length === 0"
          >
            <font-awesome-icon :icon="icons.faCheck" />
            {{ $t("dashboard.confirm") }}
          </ButtonComponent>
        </div>
      </div>
    </template>
  </Modal>
</template>

<script>
import DragAndDropUpload from "./DragAndDropUpload.vue";
import Modal from "./Modal.vue";
import SelectMediaGrid from "./SelectMediaGrid.vue";
import ButtonComponent from "./ButtonComponent.vue";
import { faCheck } from "@fortawesome/free-solid-svg-icons";

export default {
  components: { Modal, DragAndDropUpload, SelectMediaGrid, ButtonComponent },
  emits: ["close", "select"],
  props: {
    category: {
      type: String,
      default: "general",
    },
    maxSelect: {
      type: Number,
      default: 1,
    },
    preSelected: {
      type: Array,
      default: () => [],
    },
    extensions: {
      type: Array,
      default: () => [],
    },
  },
  data() {
    return {
      selected: [],
      gridKey: 0,
      icons: {
        faCheck,
      },
    };
  },
  methods: {
    selectItemsHandler(selected) {
      this.selected = selected;
    },
    selectAndClose() {
      this.$emit("select", this.selected);
      this.close();
    },
    close() {
      this.$emit("close", true);
    },
    handleUploadsFinished({ succeeded }) {
      if (succeeded.length === 0) return;
      const uploaded = succeeded.filter(
        (file) =>
          this.extensions.length === 0 ||
          this.extensions
            .map((e) => e.toLowerCase())
            .includes(file.extension?.toLowerCase()),
      );
      this.selected = [...this.selected, ...uploaded].slice(-this.maxSelect);
      this.gridKey++;
    },
  },
  created() {
    this.selected = [...(this.preSelected || [])];
  },
};
</script>
