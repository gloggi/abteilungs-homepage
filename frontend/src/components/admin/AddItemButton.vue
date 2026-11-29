<template>
  <button
    type="button"
    @click="openModal"
    @dragenter.prevent="increaseHeight = true"
    @dragleave.prevent="increaseHeight = false"
    @dragover.prevent
    @drop="handleDrop"
    class="my-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-4 text-sm font-medium ring-offset-white transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 [&_svg]:size-4!"
    :class="buttonClasses"
  >
    <template v-if="dragging">{{ dragText }}</template>
    <template v-else>
      <font-awesome-icon :icon="icons.faPlus" />
      {{ addText }}
    </template>
  </button>
  <Modal v-if="showModal" @close="closeModal" :size="modalSize">
    <div class="p-1">
      <h1 class="text-3xl font-bold pb-4 text-gray-900">{{ modalTitle }}</h1>
      <div
        class="grid grid-cols-2 lg:grid-cols-4 gap-4"
        :class="{ 'overflow-y-auto': true }"
      >
        <div
          v-for="(item, index) in items"
          :key="index"
          @click="select(item)"
          class="group flex flex-col bg-gray-100 hover:bg-gray-200 rounded-xl p-3 space-y-3 cursor-pointer transition-all border border-transparent hover:border-gray-300 shadow-xs hover:shadow-md"
        >
          <div
            class="aspect-square bg-white rounded-lg flex justify-center items-center p-4 shadow-inner group-hover:scale-105 transition-transform duration-200"
          >
            <component
              :is="item.component"
              class="h-full w-full text-gray-700"
              v-if="item.component"
            />
            <p v-else class="font-serif text-5xl text-gray-400 select-none">
              {{ item.name ? item.name.substring(0, 1) : "?" }}
            </p>
          </div>
          <div class="px-1">
            <p
              class="font-medium text-sm text-center text-gray-800 wrap-break-word leading-tight group-hover:text-black"
            >
              {{ item.name }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </Modal>
</template>

<script>
import Modal from "./Modal.vue";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

export default {
  name: "AddItemButton",
  components: {
    Modal,
  },
  props: {
    items: {
      type: Array,
      required: true,
    },
    dragging: {
      type: Boolean,
      default: false,
    },
    dragText: {
      type: String,
      default: "Drop here",
    },
    addText: {
      type: String,
      default: "Add Item",
    },
    modalTitle: {
      type: String,
      default: "Select Item",
    },
    sortKey: {
      type: Number,
      required: true,
    },
    modalSize: {
      type: String,
      default: "xl",
    },
  },
  emits: ["select", "changeOrder"],
  data() {
    return {
      showModal: false,
      increaseHeight: false,
      icons: {
        faPlus,
      },
    };
  },
  computed: {
    buttonClasses() {
      return [
        this.dragging
          ? "border-gray-400 bg-gray-100 text-gray-900"
          : "border-gray-300 bg-white text-gray-500 hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900",
        this.increaseHeight ? "h-32" : "min-h-10 py-2",
      ];
    },
  },
  methods: {
    openModal() {
      this.showModal = true;
      this.increaseHeight = false;
    },
    closeModal() {
      this.showModal = false;
    },
    handleDrop(e) {
      this.increaseHeight = false;
      const data = e.dataTransfer.getData("text");
      try {
        if (data) {
          const field = JSON.parse(data);
          field.sort = this.sortKey + 0.5;
          this.$emit("changeOrder", field);
        }
      } catch (err) {
        console.error("Failed to parse drop data", err);
      }
    },
    select(item) {
      const { component: _component, ...rest } = item;

      this.$emit("select", { ...rest, sort: this.sortKey + 0.5 });
      this.closeModal();
    },
  },
};
</script>
