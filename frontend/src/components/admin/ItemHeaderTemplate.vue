<template>
  <PageHeader :title="title" class="pt-6">
    <template #back-button>
      <ActionButton
        :to="{ name: backLinkTo }"
        :toolTipText="$t('dashboard.back')"
      >
        <font-awesome-icon :icon="icons.faChevronLeft" />
      </ActionButton>
    </template>
    <template #actions>
      <slot name="buttons-before"></slot>
      <ActionButton
        v-if="!noDelete"
        @click="confirmDelete"
        :toolTipText="$t('dashboard.deleteItem')"
      >
        <font-awesome-icon :icon="icons.faTrash" />
      </ActionButton>
      <slot name="buttons-after"></slot>
      <ButtonComponent v-if="!noUpdate" :loading="isSaving" @click="updateItem">
        <font-awesome-icon :icon="isNew ? icons.faPlus : icons.faCheck" />
        {{ isNew ? $t("dashboard.create") : $t("dashboard.save") }}
      </ButtonComponent>
    </template>
  </PageHeader>

  <ConfirmDeleteModal
    v-if="showDeleteModal"
    @close="showDeleteModal = false"
    @confirm="deleteItem"
  />
</template>
<script>
import PageHeader from "../../components/admin/PageHeader.vue";
import {
  faCheck,
  faChevronLeft,
  faTrash,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import ActionButton from "./ActionButton.vue";
import ButtonComponent from "./ButtonComponent.vue";
import ConfirmDeleteModal from "./ConfirmDeleteModal.vue";
export default {
  components: {
    PageHeader,
    ActionButton,
    ButtonComponent,
    ConfirmDeleteModal,
  },
  props: [
    "title",
    "content",
    "backLinkTo",
    "entity",
    "noDelete",
    "noUpdate",
    "modelName",
  ],
  emits: ["errors", "clearErrors", "updatedItem"],
  data() {
    return {
      icons: {
        faCheck,
        faChevronLeft,
        faTrash,
        faPlus,
      },
      isDragging: false,
      isSaving: false,
      showDeleteModal: false,
    };
  },
  computed: {
    contentId() {
      return this.$route.params.id;
    },
    isNew() {
      return this.contentId === "new";
    },
  },
  methods: {
    confirmDelete() {
      if (this.contentId === "new") {
        this.$router.push({ name: this.backLinkTo });
        return;
      }
      this.showDeleteModal = true;
    },
    async deleteItem() {
      this.showDeleteModal = false;
      if (this.contentId === "new") {
        this.$router.push({ name: this.backLinkTo });
        return;
      }
      try {
        await this.callApi("delete", `/${this.entity}/${this.contentId}`);
        if (this.modelName) {
          this.notifyModel(this.modelName, "delete");
        } else {
          this.notifyUser(this.$t("dashboard.itemDeleted"));
        }
        this.$router.push({ name: this.backLinkTo });
      } catch (e) {
        if (this.modelName) {
          this.notifyModel(this.modelName, "delete", true);
        } else {
          console.log(e);
        }
      }
    },
    async createItem() {
      this.$emit("clearErrors");
      try {
        const response = await this.callApi(
          "post",
          `/${this.entity}`,
          this.content,
        );
        if (response.data.id) {
          this.$router.push({
            name: this.$route.name,
            params: { id: response.data.id },
          });
        }
        if (this.modelName) {
          this.notifyModel(this.modelName, "create");
        } else {
          this.notifyUser(this.$t("dashboard.itemCreated"));
        }
      } catch (e) {
        if (e.response.status === 422) {
          this.$emit("errors", e.response.data.errors);
        } else if (e.response.status === 403) {
          this.notifyUser(this.$t("dashboard.noPermission"), true);
        } else if (this.modelName) {
          this.notifyModel(this.modelName, "create", true);
        }
      }
    },
    async updateItem() {
      if (this.isSaving) return;
      this.isSaving = true;
      try {
        await this.saveItem();
      } finally {
        this.isSaving = false;
      }
    },
    async saveItem() {
      if (this.contentId === "new") {
        await this.createItem();
        return;
      }
      try {
        await this.callApi(
          "put",
          `/${this.entity}/${this.contentId}`,
          this.content,
        );
        this.$emit("updatedItem");

        if (this.modelName) {
          this.notifyModel(this.modelName, "update");
        } else {
          this.notifyUser(this.$t("dashboard.itemUpdated"));
        }
      } catch (e) {
        this.handleErrors(e);
      }
    },
    handleErrors(e) {
      if (e.response.status === 422) {
        this.$emit("errors", e.response.data.errors);
      } else if (e.response.status === 403) {
        this.notifyUser(this.$t("dashboard.noPermission"), true);
      } else if (this.modelName) {
        this.notifyModel(this.modelName, "update", true);
      }
    },
  },
};
</script>
