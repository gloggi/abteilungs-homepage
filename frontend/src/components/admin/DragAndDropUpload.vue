<template>
  <div class="space-y-3">
    <DragAndDropField
      :accept="acceptAttribute"
      :hint="hint"
      @droppedFile="enqueue"
    />

    <div
      v-if="uploads.length > 0"
      class="rounded-md border border-gray-200 bg-white"
    >
      <div
        class="flex items-center justify-between gap-2 border-b border-gray-200 px-3 py-2"
      >
        <p class="text-xs font-medium text-gray-500" aria-live="polite">
          {{ summaryText }}
        </p>
        <ButtonComponent
          v-if="!isBusy"
          variant="ghost"
          size="sm"
          @click="clearFinished"
        >
          {{ $t("dashboard.upload.clearList") }}
        </ButtonComponent>
      </div>

      <ul class="max-h-64 divide-y divide-gray-100 overflow-y-auto">
        <li
          v-for="upload in uploads"
          :key="upload.id"
          class="flex items-center gap-3 px-3 py-2"
        >
          <span class="flex size-5 shrink-0 items-center justify-center">
            <font-awesome-icon
              v-if="upload.status === 'done'"
              :icon="icons.faCircleCheck"
              class="text-green-600"
            />
            <font-awesome-icon
              v-else-if="upload.status === 'error'"
              :icon="icons.faCircleExclamation"
              class="text-red-500"
            />
            <font-awesome-icon
              v-else-if="upload.status === 'canceled'"
              :icon="icons.faBan"
              class="text-gray-400"
            />
            <font-awesome-icon
              v-else-if="upload.status === 'queued'"
              :icon="icons.faClock"
              class="text-gray-400"
            />
            <font-awesome-icon
              v-else
              :icon="icons.faSpinner"
              spin
              class="text-gray-500"
            />
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <p class="truncate text-sm text-gray-900" :title="upload.name">
                {{ upload.name }}
              </p>
              <span class="shrink-0 text-xs text-gray-500 tabular-nums">
                {{ statusText(upload) }}
              </span>
            </div>

            <div
              v-if="
                upload.status === 'uploading' || upload.status === 'processing'
              "
              class="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100"
              role="progressbar"
              :aria-label="upload.name"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="Math.round(upload.progress * 100)"
            >
              <div
                class="h-full rounded-full bg-gray-900 transition-[width] duration-200"
                :class="{ 'animate-pulse': upload.status === 'processing' }"
                :style="{ width: `${Math.round(upload.progress * 100)}%` }"
              ></div>
            </div>

            <p v-if="upload.error" class="mt-0.5 text-xs text-red-500">
              {{ upload.error }}
            </p>
          </div>

          <ActionButton
            v-if="upload.status === 'queued' || upload.status === 'uploading'"
            variant="ghost"
            size="icon-sm"
            :toolTipText="$t('dashboard.upload.cancel')"
            @click="cancel(upload)"
          >
            <font-awesome-icon :icon="icons.faXmark" />
          </ActionButton>
        </li>
      </ul>
    </div>
  </div>
</template>

<script>
import {
  faBan,
  faCircleCheck,
  faCircleExclamation,
  faClock,
  faSpinner,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import DragAndDropField from "./DragAndDropField.vue";
import ButtonComponent from "./ButtonComponent.vue";
import ActionButton from "./ActionButton.vue";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  formatFileSize,
  getUploadErrorMessage,
  loadUploadLimits,
  validateUploadFile,
} from "../../utils/uploadUtils";

let nextId = 0;

export default {
  emits: ["uploadedFile", "finished", "busy"],
  components: { DragAndDropField, ButtonComponent, ActionButton },
  props: {
    category: { type: String, default: "general" },
    extensions: { type: Array, default: () => [] },
  },
  data() {
    return {
      uploads: [],
      running: false,
      maxBytes: null,
      limitsLoaded: null,
      batch: { succeeded: [], failed: 0 },
      icons: {
        faBan,
        faCircleCheck,
        faCircleExclamation,
        faClock,
        faSpinner,
        faXmark,
      },
    };
  },
  computed: {
    allowedExtensions() {
      const requested = this.extensions.map((e) => e.toLowerCase());
      const allowed = requested.length
        ? ALLOWED_UPLOAD_EXTENSIONS.filter((e) => requested.includes(e))
        : ALLOWED_UPLOAD_EXTENSIONS;
      return allowed.length ? allowed : ALLOWED_UPLOAD_EXTENSIONS;
    },
    acceptAttribute() {
      return this.allowedExtensions.map((e) => `.${e}`).join(",");
    },
    hint() {
      const types = this.allowedExtensions
        .filter((e) => e !== "jpeg")
        .map((e) => e.toUpperCase())
        .join(", ");
      return this.maxBytes
        ? this.$t("dashboard.upload.hint", {
            types,
            max: formatFileSize(this.maxBytes),
          })
        : this.$t("dashboard.upload.hintNoLimit", { types });
    },
    isBusy() {
      return this.uploads.some(
        (u) =>
          u.status === "queued" ||
          u.status === "uploading" ||
          u.status === "processing",
      );
    },
    summaryText() {
      const total = this.uploads.length;
      const done = this.uploads.filter((u) => u.status === "done").length;
      const failed = this.uploads.filter((u) => u.status === "error").length;
      if (this.isBusy) {
        const settled = this.uploads.filter(
          (u) => !["queued", "uploading", "processing"].includes(u.status),
        ).length;
        return this.$t("dashboard.upload.progressSummary", {
          done: settled,
          total,
        });
      }
      return failed
        ? this.$t("dashboard.upload.finishedWithErrors", { done, failed })
        : this.$t("dashboard.upload.finished", { done });
    },
  },
  watch: {
    isBusy(value) {
      this.$emit("busy", value);
    },
  },
  beforeUnmount() {
    this.uploads.forEach((u) => u.controller?.abort());
  },
  created() {
    this.limitsLoaded = loadUploadLimits(this.callApi).then(({ maxSize }) => {
      this.maxBytes = maxSize;
    });
  },
  methods: {
    async enqueue(file) {
      await this.limitsLoaded;
      const error = validateUploadFile(
        file,
        this.$t,
        this.allowedExtensions,
        this.maxBytes,
      );
      const upload = {
        id: ++nextId,
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: error ? "error" : "queued",
        error,
        controller: null,
      };
      this.uploads.unshift(upload);
      if (error) {
        this.batch.failed++;
        if (!this.running) this.$nextTick(() => this.processQueue());
        return;
      }
      this.processQueue();
    },
    async processQueue() {
      if (this.running) return;
      this.running = true;
      let next;
      while ((next = this.findLast("queued"))) {
        await this.uploadOne(next);
      }
      this.running = false;
      this.finishBatch();
    },
    findLast(status) {
      for (let i = this.uploads.length - 1; i >= 0; i--) {
        if (this.uploads[i].status === status) return this.uploads[i];
      }
      return null;
    },
    async uploadOne(entry) {
      const upload = this.uploads.find((u) => u.id === entry.id);
      upload.status = "uploading";
      upload.controller = new AbortController();
      try {
        const response = await this.uploadToApi("/files", upload.file, {
          fields: { category: this.category },
          signal: upload.controller.signal,
          onProgress: (progress) => {
            upload.progress = progress;
            if (progress >= 1) upload.status = "processing";
          },
        });
        upload.status = "done";
        upload.progress = 1;
        this.batch.succeeded.push(response.data);
        this.$emit("uploadedFile", response.data);
      } catch (e) {
        if (e?.code === "ERR_CANCELED") {
          upload.status = "canceled";
        } else {
          console.error(e);
          upload.status = "error";
          upload.error = getUploadErrorMessage(e, this.$t, this.maxBytes);
          this.batch.failed++;
        }
      } finally {
        upload.controller = null;
        upload.file = null;
      }
    },
    finishBatch() {
      const { succeeded, failed } = this.batch;
      if (succeeded.length === 0 && failed === 0) return;
      this.batch = { succeeded: [], failed: 0 };

      if (failed === 0) {
        this.notifyUser(
          succeeded.length === 1
            ? this.$t("dashboard.notifications.uploaded", {
                name: succeeded[0].name,
              })
            : this.$t("dashboard.upload.toastSuccess", {
                count: succeeded.length,
              }),
        );
      } else {
        this.notifyUser(
          this.$t("dashboard.upload.toastErrors", {
            failed,
            total: failed + succeeded.length,
          }),
          true,
        );
      }
      this.$emit("finished", { succeeded, failed });
    },
    cancel(upload) {
      if (upload.status === "uploading") {
        upload.controller?.abort();
        return;
      }
      upload.status = "canceled";
      upload.file = null;
    },
    clearFinished() {
      this.uploads = this.uploads.filter((u) =>
        ["queued", "uploading", "processing"].includes(u.status),
      );
    },
    statusText(upload) {
      switch (upload.status) {
        case "queued":
          return this.$t("dashboard.upload.queued");
        case "uploading":
          return `${Math.round(upload.progress * 100)} %`;
        case "processing":
          return this.$t("dashboard.upload.processing");
        case "canceled":
          return this.$t("dashboard.upload.canceled");
        default:
          return formatFileSize(upload.size);
      }
    },
  },
};
</script>
