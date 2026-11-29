<template>
  <div class="space-y-2">
    <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="image in preSelectedImages"
        :key="image.id"
        class="group relative overflow-hidden rounded-md border border-gray-200 bg-gray-50"
      >
        <img
          :src="`${backendURL}${image.thumbnail}`"
          :alt="image.name || ''"
          class="w-full object-cover"
          :class="aspectClass"
        />
        <div
          class="absolute right-2 top-2 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
        >
          <ActionButton
            variant="outline-solid"
            :toolTipText="$t('dashboard.removeImage')"
            @click="removeSelectedImage(image)"
          >
            <font-awesome-icon :icon="icons.faXmark" class="h-4 w-4" />
            <span class="sr-only">{{ $t("dashboard.removeImage") }}</span>
          </ActionButton>
        </div>
      </li>
      <li>
        <button
          type="button"
          @click="showModal = true"
          class="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-gray-300 bg-white text-sm font-medium text-gray-500 ring-offset-white transition-colors hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2"
          :class="aspectClass"
        >
          <font-awesome-icon :icon="icons.faPlus" class="h-4 w-4" />
          {{ $t("dashboard.addImage") }}
        </button>
      </li>
    </ul>
    <InfoField v-if="info" :info="info" />
    <MediaModal
      v-if="showModal"
      @close="showModal = false"
      :extensions="['jpg', 'jpeg', 'png', 'gif', 'svg']"
      :pre-selected="preSelectedImages"
      @select="selectHandler"
      :max-select="1000"
    />
  </div>
</template>

<script>
import { faXmark, faPlus } from "@fortawesome/free-solid-svg-icons";
import MediaModal from "./MediaModal.vue";
import InfoField from "./InfoField.vue";
import ActionButton from "./ActionButton.vue";

export default {
  components: { MediaModal, InfoField, ActionButton },
  props: ["item", "modelValue", "info"],
  emits: ["changeImages"],
  data() {
    return {
      showModal: false,
      preSelectedImages: undefined,
      icons: {
        faXmark,
        faPlus,
      },
    };
  },
  computed: {
    // Preview the crop the visitor will see on pages: 16:9 for the big
    // header, 32:9 for the small one. Items without that option use 16:9.
    aspectClass() {
      if (!this.item || !("bigHeader" in this.item)) return "aspect-video";
      return this.item.bigHeader ? "aspect-video" : "aspect-[32/9]";
    },
  },
  methods: {
    selectHandler(selectedImages) {
      this.preSelectedImages = selectedImages;
      this.$emit("changeImages", { id: this.item.id, files: selectedImages });
    },
    removeSelectedImage(image) {
      this.preSelectedImages = this.preSelectedImages.filter(
        (i) => i.id !== image.id,
      );
      this.selectHandler(this.preSelectedImages);
    },
  },
  created() {
    this.preSelectedImages = this.item.files;
  },
};
</script>
