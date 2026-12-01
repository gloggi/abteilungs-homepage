<template>
  <div class="mx-auto max-w-7xl pt-6">
    <PageHeader :title="$t('dashboard.media')">
      <template #actions>
        <ButtonComponent @click="showUploadModal = true">
          <font-awesome-icon :icon="icons.faPlus" />
          {{ $t("dashboard.uploadFile") }}
        </ButtonComponent>
      </template>
    </PageHeader>

    <SearchField
      :modelValue="search"
      @update:modelValue="onSearch"
      :filter="filter"
      @update:filter="onFilter"
      :filter-options="filterOptions"
      :placeholder="$t('dashboard.searchFiles')"
    />

    <div class="relative min-h-[400px]">
      <MediaGrid
        v-if="files.length > 0 || !loading"
        :files="files"
        @open="openFile"
        @delete="confirmDelete"
      />
      <div
        v-if="loading"
        class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        :class="{ 'mt-4': files.length > 0 }"
      >
        <div
          v-for="i in files.length === 0 ? 12 : 6"
          :key="`skeleton-${i}`"
          class="flex flex-col rounded-xl border border-gray-200 bg-white shadow-xs animate-pulse"
        >
          <div class="aspect-square w-full rounded-t-xl bg-white"></div>
          <div class="flex flex-col p-3">
            <div class="h-4 w-3/4 rounded-md bg-gray-200"></div>
            <div class="mt-3 flex items-center justify-between">
              <div class="h-3 w-10 rounded-md bg-gray-200"></div>
              <div class="h-3 w-12 rounded-md bg-gray-200"></div>
            </div>
          </div>
        </div>
      </div>

      <div ref="sentinel" class="h-1"></div>
    </div>

    <MediaDetailModal
      v-if="showModal && selectedFile"
      :file="selectedFile"
      :cacheBust="cacheBust"
      :replacing="replacing"
      :replaceProgress="replaceProgress"
      @close="closeModal"
      @update="updateFile"
      @delete="confirmDelete(selectedFile)"
      @replace="replaceFile"
    />

    <Modal
      v-if="showUploadModal"
      :title="$t('dashboard.uploadFile')"
      size="lg"
      @close="closeUploadModal"
    >
      <DragAndDropUpload
        @busy="uploadBusy = $event"
        @finished="onUploadsFinished"
      />
    </Modal>

    <ConfirmDeleteModal
      v-if="showDeleteModal"
      @close="showDeleteModal = false"
      @confirm="executeDelete"
      :message="$t('dashboard.confirmDelete')"
    />
  </div>
</template>

<script>
import SearchField from "../../components/admin/SearchField.vue";
import PageHeader from "../../components/admin/PageHeader.vue";
import MediaGrid from "../../components/admin/media/MediaGrid.vue";
import MediaDetailModal from "../../components/admin/media/MediaDetailModal.vue";
import DragAndDropUpload from "../../components/admin/DragAndDropUpload.vue";
import Modal from "../../components/admin/Modal.vue";
import { debounce } from "lodash";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import ButtonComponent from "../../components/admin/ButtonComponent.vue";
import ConfirmDeleteModal from "../../components/admin/ConfirmDeleteModal.vue";
import {
  getUploadErrorMessage,
  loadUploadLimits,
  validateUploadFile,
} from "../../utils/uploadUtils";

export default {
  components: {
    SearchField,
    PageHeader,
    MediaGrid,
    MediaDetailModal,
    DragAndDropUpload,
    Modal,
    FontAwesomeIcon,
    ButtonComponent,
    ConfirmDeleteModal,
  },
  data() {
    return {
      files: [],
      currentPage: 1,
      lastPage: 1,
      total: 0,
      perPage: 54,
      search: "",
      filter: "",
      loading: false,
      showModal: false,
      showUploadModal: false,
      uploadBusy: false,
      replacing: false,
      replaceProgress: 0,
      requestId: 0,
      showDeleteModal: false,
      selectedFile: null,
      fileToDelete: null,
      cacheBust: Date.now(),
      observer: null,
      extensionMap: {
        image: "jpg,jpeg,png,gif,webp,svg,bmp,tiff,ico",
        document: "pdf,doc,docx,txt,rtf,odt",
        spreadsheet: "xls,xlsx,csv,ods",
        audio: "mp3,wav,ogg,m4a",
        video: "mp4,mov,avi,webm,mkv",
        archive: "zip,rar,7z,tar,gz",
      },
      icons: {
        faPlus,
      },
    };
  },
  computed: {
    filterOptions() {
      return [
        { value: "", label: this.$t("dashboard.allTypes") },
        { value: "image", label: this.$t("dashboard.images") },
        { value: "document", label: this.$t("dashboard.documents") },
        { value: "spreadsheet", label: this.$t("dashboard.spreadsheets") },
        { value: "audio", label: this.$t("dashboard.audio") },
        { value: "video", label: this.$t("dashboard.video") },
        { value: "archive", label: this.$t("dashboard.archives") },
      ];
    },
    hasMorePages() {
      return this.currentPage <= this.lastPage;
    },
  },
  mounted() {
    this.$nextTick(() => {
      this.setupObserver();
    });
  },
  beforeUnmount() {
    if (this.observer) {
      this.observer.disconnect();
    }
  },
  async created() {
    await this.loadMore();
  },
  methods: {
    resetAndLoad() {
      this.requestId++;
      this.loading = false;
      this.currentPage = 1;
      this.files = [];
      this.total = 0;
      this.lastPage = 1;
      this.loadMore();
    },
    async loadMore() {
      if (this.loading || !this.hasMorePages) return;

      const requestId = this.requestId;
      this.loading = true;
      try {
        const params = {
          per_page: this.perPage,
          page: this.currentPage,
        };

        if (this.search) {
          params.search = this.search;
        }

        if (this.filter && this.extensionMap[this.filter]) {
          params.extensions = this.extensionMap[this.filter];
        }

        const response = await this.callApi("get", "/files", null, { params });
        if (requestId !== this.requestId) return;
        if (response.status == 204) {
          this.currentPage = 1;
          this.files = [];
          this.total = 0;
          this.lastPage = 1;
          this.loading = false;
          return;
        }

        const newItems = response.data.data;
        this.files = [...this.files, ...newItems];
        this.lastPage = response.data.lastPage;
        this.total = response.data.total;
        this.perPage = response.data.perPage;
        this.currentPage++;
      } catch (e) {
        if (requestId !== this.requestId) return;
        console.error(e);
        this.notifyUser(this.$t("dashboard.noFilesFound"), "error");
      } finally {
        if (requestId === this.requestId) this.loading = false;
      }
    },

    setupObserver() {
      this.observer = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && !this.loading && this.hasMorePages) {
            this.loadMore();
          }
        },
        {
          rootMargin: "200px",
        },
      );
      if (this.$refs.sentinel) {
        this.observer.observe(this.$refs.sentinel);
      }
    },

    onSearch: debounce(function (val) {
      this.search = val;
      this.resetAndLoad();
    }, 300),

    onFilter(val) {
      this.filter = val;
      this.resetAndLoad();
    },

    closeUploadModal() {
      if (this.uploadBusy) {
        this.notifyUser(this.$t("dashboard.upload.waitForUploads"), true);
        return;
      }
      this.showUploadModal = false;
    },

    onUploadsFinished({ succeeded, failed }) {
      if (succeeded.length > 0) this.resetAndLoad();
      if (failed === 0) this.showUploadModal = false;
    },

    openFile(file) {
      this.selectedFile = file;
      this.showModal = true;
    },

    closeModal() {
      this.showModal = false;
      setTimeout(() => {
        this.selectedFile = null;
      }, 300);
    },

    confirmDelete(file) {
      this.fileToDelete = file;
      this.showDeleteModal = true;
    },

    executeDelete() {
      this.showDeleteModal = false;
      if (this.fileToDelete) {
        this.deleteFile(this.fileToDelete);
        this.fileToDelete = null;
      }
    },

    async deleteFile(file) {
      try {
        await this.callApi("delete", `/files/${file.id}`);
        this.files = this.files.filter((f) => f.id !== file.id);
        this.total--;
        this.notifyUser(this.$t("dashboard.itemDeleted"));
        if (
          this.showModal &&
          this.selectedFile &&
          this.selectedFile.id === file.id
        ) {
          this.closeModal();
        }
      } catch (e) {
        console.error(e);
        this.notifyUser("Error deleting file", "error");
      }
    },

    async updateFile(updatedFile) {
      try {
        await this.callApi("put", `/files/${updatedFile.id}`, {
          name: updatedFile.name,
          category: updatedFile.category,
        });

        const index = this.files.findIndex((f) => f.id === updatedFile.id);
        if (index !== -1) {
          this.files[index] = { ...this.files[index], ...updatedFile };
        }

        this.notifyUser(this.$t("dashboard.itemUpdated"));
        this.selectedFile = { ...this.selectedFile, ...updatedFile };
      } catch (e) {
        console.error(e);
        this.notifyUser("Error updating file", "error");
      }
    },

    async replaceFile(file) {
      if (this.replacing || !this.selectedFile) return;
      const original = this.selectedFile;
      const allowed = [original.extension.toLowerCase()];
      if (allowed.includes("jpg") || allowed.includes("jpeg")) {
        allowed.push("jpg", "jpeg");
      }
      const { maxSize } = await loadUploadLimits(this.callApi);
      const error = validateUploadFile(file, this.$t, allowed, maxSize);
      if (error) {
        this.notifyUser(error, true);
        return;
      }

      this.replacing = true;
      this.replaceProgress = 0;
      try {
        const response = await this.uploadToApi(`/files/${original.id}`, file, {
          onProgress: (progress) => (this.replaceProgress = progress),
        });
        const updated = response.data;
        const index = this.files.findIndex((f) => f.id === updated.id);
        if (index !== -1) this.files[index] = updated;
        if (this.selectedFile?.id === updated.id) this.selectedFile = updated;
        this.cacheBust = Date.now();
        this.notifyUser(
          this.$t("dashboard.notifications.updated", { name: updated.name }),
        );
      } catch (e) {
        console.error(e);
        this.notifyUser(getUploadErrorMessage(e, this.$t, maxSize), true);
      } finally {
        this.replacing = false;
      }
    },
  },
};
</script>

<style></style>
