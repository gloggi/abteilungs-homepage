<template>
  <div>
    <div class="flex flex-wrap gap-3">
      <div
        v-for="(image, i) in preSelectedImages"
        :key="i"
        class="group relative"
      >
        <img
          :src="`${backendURL}${image.thumbnail}`"
          :alt="image.name || ''"
          class="h-48 rounded-md border border-gray-200 object-cover"
          style="aspect-ratio: 1/1.414"
        />
        <div
          class="absolute right-2 top-2 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
        >
          <ActionButton
            size="icon-sm"
            :toolTipText="$t('dashboard.removeFile')"
            @click="removeSelectedImage(image)"
          >
            <font-awesome-icon :icon="icons.faXmark" />
          </ActionButton>
        </div>
      </div>
      <button
        type="button"
        @click="showModal = true"
        class="flex h-48 cursor-pointer items-center justify-center rounded-md border border-dashed border-gray-300 bg-white text-gray-500 ring-offset-white transition-colors hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 [&_svg]:size-4!"
        style="aspect-ratio: 1/1.414"
        :aria-label="$t('dashboard.addFile')"
      >
        <font-awesome-icon :icon="icons.faPlus" />
      </button>
    </div>
    <InfoField v-if="info" :info="info" />
    <MediaModal
      v-if="showModal"
      @close="showModal = false"
      :extensions="['pdf', 'docx', 'xlsx', 'pptx', 'zip', 'mp3', 'mp4']"
      :pre-selected="preSelectedImages"
      @select="selectHandler"
      :max-select="1000"
    />
  </div>
</template>

<script>
import { faXmark, faTrash, faPlus } from "@fortawesome/free-solid-svg-icons";

import MediaModal from "./MediaModal.vue";
import InfoField from "./InfoField.vue";
import ActionButton from "./ActionButton.vue";

export default {
  components: { MediaModal, InfoField, ActionButton },
  props: ["item", "modelValue", "info"],
  emits: ["changeFiles"],
  data() {
    return {
      imageItem: undefined,
      showModal: false,
      preSelectedImages: undefined,
      selectedImages: undefined,
      icons: {
        faXmark,
        faTrash,
        faPlus,
      },
    };
  },
  methods: {
    selectHandler(selectedImages) {
      this.preSelectedImages = selectedImages;
      this.$emit("changeFiles", { id: this.item.id, files: selectedImages });
    },
    removeSelectedImage(image) {
      this.preSelectedImages = this.preSelectedImages.filter(
        (i) => i.id !== image.id,
      );
      this.selectHandler(this.preSelectedImages);
    },
  },
  computed: {},
  created() {
    const files = this.item.files;
    this.preSelectedImages = files ? [...files] : [];
  },
};
</script>

<style></style>
