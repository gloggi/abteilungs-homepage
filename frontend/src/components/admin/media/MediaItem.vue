<template>
  <div
    class="group relative flex flex-col rounded-xl border border-gray-200 bg-white shadow-xs transition-all duration-200 hover:border-gray-300 hover:shadow-md"
  >
    <div
      class="relative aspect-square w-full cursor-pointer overflow-hidden rounded-t-xl bg-gray-50"
      @click="$emit('open', file)"
    >
      <img
        v-if="isImage(file)"
        :src="getThumbnail(file)"
        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        alt="File thumbnail"
        loading="lazy"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-gray-400"
      >
        <font-awesome-icon :icon="getFileIcon(file)" class="h-12 w-12" />
      </div>

      <div
        class="absolute right-2 top-2 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
      >
        <ActionButton
          size="icon-sm"
          :toolTipText="$t('dashboard.deleteFile')"
          @click.stop="$emit('delete', file)"
        >
          <font-awesome-icon :icon="icons.trash" />
        </ActionButton>
      </div>
    </div>

    <div class="flex flex-col p-3">
      <div class="flex items-center justify-between">
        <span
          class="truncate text-sm font-medium text-gray-900"
          :title="file.name"
        >
          {{ file.name }}
        </span>
      </div>
      <div class="mt-1 flex items-center justify-between text-xs text-gray-500">
        <span class="uppercase font-semibold tracking-wider">{{
          file.extension
        }}</span>
        <span>{{ formatFilesize(file.size) }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import {
  faFilePdf,
  faFileWord,
  faFileExcel,
  faFileImage,
  faFileAudio,
  faFileVideo,
  faFileZipper,
  faFile,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import ActionButton from "../ActionButton.vue";

export default {
  name: "MediaItem",
  components: {
    ActionButton,
    FontAwesomeIcon,
  },
  props: {
    file: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      icons: {
        pdf: faFilePdf,
        doc: faFileWord,
        docx: faFileWord,
        xls: faFileExcel,
        xlsx: faFileExcel,
        png: faFileImage,
        jpg: faFileImage,
        jpeg: faFileImage,
        gif: faFileImage,
        mp3: faFileAudio,
        wav: faFileAudio,
        mp4: faFileVideo,
        mov: faFileVideo,
        zip: faFileZipper,
        rar: faFileZipper,
        default: faFile,
        trash: faTrash,
      },
    };
  },
  methods: {
    isImage(file) {
      const imageTypes = new Set([
        "png",
        "jpeg",
        "jpg",
        "gif",
        "svg",
        "bmp",
        "webp",
        "tiff",
        "ico",
        "pdf",
      ]);
      return imageTypes.has(file.extension.toLowerCase());
    },
    getThumbnail(file) {
      if (!file.thumbnail) return "";
      if (file.thumbnail.startsWith("http")) return file.thumbnail;
      const version = file.updatedAt
        ? `?v=${encodeURIComponent(file.updatedAt)}`
        : "";
      return `${this.backendURL}${file.thumbnail}${version}`;
    },
    getFileIcon(file) {
      const ext = file.extension.toLowerCase();
      return this.icons[ext] || this.icons.default;
    },
    formatFilesize(size) {
      if (!size) return "";
      const i = Math.floor(Math.log(size) / Math.log(1024));
      return (
        (size / Math.pow(1024, i)).toFixed(2) * 1 +
        " " +
        ["B", "kB", "MB", "GB", "TB"][i]
      );
    },
  },
};
</script>
