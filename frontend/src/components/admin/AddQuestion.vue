<template>
  <button
    type="button"
    @click="select"
    @dragenter.prevent="increaseHeight = true"
    @dragleave.prevent="increaseHeight = false"
    @dragover.prevent
    @drop="handleDrop"
    class="my-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-4 text-sm font-medium ring-offset-white transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2 [&_svg]:size-4!"
    :class="[
      dragging
        ? 'border-gray-400 bg-gray-100 text-gray-900'
        : 'border-gray-300 bg-white text-gray-500 hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900',
      increaseHeight ? 'h-32' : 'min-h-10 py-2',
    ]"
  >
    <template v-if="dragging">{{ $t("dashboard.dropPageItemHere") }}</template>
    <template v-else>
      <font-awesome-icon :icon="icons.faPlus" />
      {{ $t("dashboard.clickToAddQuestionItem") }}
    </template>
  </button>
</template>
<script>
import { faPlus } from "@fortawesome/free-solid-svg-icons";
export default {
  data() {
    return {
      increaseHeight: false,
      icons: {
        faPlus,
      },
    };
  },
  computed: {
    isDragging() {
      return this.$store.state.drag.dragging;
    },
  },
  components: {},
  props: ["sortKey", "dragging"],
  emits: ["select", "changeOrder"],
  methods: {
    handleDrop(e) {
      this.increaseHeight = false;
      const question = JSON.parse(e.dataTransfer.getData("text"));
      question.sort = this.sortKey + 0.5;
      this.$emit("changeOrder", question);
    },
    select() {
      this.$emit("select", {
        question: "",
        answer: "",
        sort: this.sortKey + 0.5,
      });
    },
  },
};
</script>
