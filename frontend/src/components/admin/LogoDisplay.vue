<template>
  <div class="group relative inline-block">
    <ColoredLogoCircle
      class="size-48 transition-all duration-300 group-hover:brightness-95"
      :src="file ? `${backendURL}${file.thumbnail}` : undefined"
      :size="size"
      :backgroundColor="backgroundColor"
      :cover="cover"
    />
    <div class="absolute bottom-2 right-2">
      <ActionButton
        size="icon-sm"
        :toolTipText="$t('dashboard.changeLogo')"
        @click="showModal = true"
      >
        <font-awesome-icon :icon="icons.faPencil" />
      </ActionButton>
    </div>
  </div>
  <MediaModal
    v-if="showModal"
    :pre-selected="[logo]"
    :extensions="allowedExtensions"
    @close="closeHandler"
    @select="selectHandler"
    :max-select="1"
  />
</template>
<script>
import MediaModal from "../../components/admin/MediaModal.vue";
import { faPencil } from "@fortawesome/free-solid-svg-icons";
import ColoredLogoCircle from "./ColoredLogoCircle.vue";
import ActionButton from "./ActionButton.vue";
export default {
  components: { MediaModal, ColoredLogoCircle, ActionButton },
  emits: ["selectImage"],
  props: {
    logo: {
      type: Object,
      default: undefined,
    },
    objectContain: {
      type: Boolean,
      default: false,
    },
    size: {
      type: Number,
      default: 100,
    },
    backgroundColor: {
      type: String,
      default: "#e5e7eb",
    },
    allowedExtensions: {
      type: Array,
      default: () => [
        "png",
        "jpeg",
        "jpg",
        "gif",
        "svg",
        "bmp",
        "webp",
        "tiff",
        "ico",
      ],
    },
    cover: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      showModal: false,
      fileId: undefined,
      file: undefined,
      icons: {
        faPencil,
      },
    };
  },
  methods: {
    closeHandler() {
      this.showModal = false;
    },
    async selectHandler(selected) {
      if (selected.length > 0) {
        const file = selected[0];
        this.file = file;
      } else {
        this.file = undefined;
      }
      this.$emit("selectImage", this.file);
    },
  },
  created() {
    this.file = this.logo;
  },
};
</script>
