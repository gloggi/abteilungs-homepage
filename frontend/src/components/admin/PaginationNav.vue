<template>
  <nav
    v-if="totalPages > 1"
    class="flex items-center justify-center gap-1"
    aria-label="Pagination"
  >
    <ButtonComponent
      variant="ghost"
      size="icon"
      :disabled="pageNumber <= 1"
      :aria-label="$t('dashboard.previous')"
      @click="$emit('goToPage', pageNumber - 1)"
    >
      <font-awesome-icon :icon="icons.faChevronLeft" />
    </ButtonComponent>

    <template v-for="(page, index) in displayedPages" :key="index">
      <span
        v-if="page === '...'"
        class="flex size-10 items-center justify-center text-gray-500"
        :aria-label="$t('dashboard.morePages')"
      >
        <font-awesome-icon :icon="icons.faEllipsis" />
      </span>

      <ButtonComponent
        v-else
        :variant="pageNumber === page ? 'outline' : 'ghost'"
        size="icon"
        :aria-current="pageNumber === page ? 'page' : undefined"
        @click="$emit('goToPage', page)"
      >
        {{ page }}
      </ButtonComponent>
    </template>

    <ButtonComponent
      variant="ghost"
      size="icon"
      :disabled="pageNumber >= totalPages"
      :aria-label="$t('dashboard.next')"
      @click="$emit('goToPage', pageNumber + 1)"
    >
      <font-awesome-icon :icon="icons.faChevronRight" />
    </ButtonComponent>
  </nav>
</template>

<script>
import ButtonComponent from "./ButtonComponent.vue";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
  faEllipsis,
} from "@fortawesome/free-solid-svg-icons";

export default {
  components: {
    ButtonComponent,
    FontAwesomeIcon,
  },
  props: ["totalItems", "itemsPerPage", "pageNumber"],
  emits: ["goToPage"],
  data() {
    return {
      icons: {
        faChevronLeft,
        faChevronRight,
        faEllipsis,
      },
    };
  },
  computed: {
    totalPages() {
      return Math.ceil(this.totalItems / this.itemsPerPage);
    },
    displayedPages() {
      const total = this.totalPages;
      const current = this.pageNumber;
      const pages = [];

      if (total <= 7) {
        for (let i = 1; i <= total; i++) {
          pages.push(i);
        }
      } else {
        if (current <= 4) {
          for (let i = 1; i <= 5; i++) {
            pages.push(i);
          }
          pages.push("...");
          pages.push(total);
        } else if (current >= total - 3) {
          pages.push(1);
          pages.push("...");
          for (let i = total - 4; i <= total; i++) {
            pages.push(i);
          }
        } else {
          pages.push(1);
          pages.push("...");
          pages.push(current - 1);
          pages.push(current);
          pages.push(current + 1);
          pages.push("...");
          pages.push(total);
        }
      }
      return pages;
    },
  },
};
</script>

<style></style>
