<template>
  <div class="flex flex-no-wrap bg-gray-200 h-full w-full fixed">
    <Sidebar />
    <div
      class="dashboard-scroll h-full min-w-0 flex-1 overflow-y-auto"
      :class="{ 'is-scrolling': isScrolling }"
      @scroll.passive="onScroll"
    >
      <div class="container mx-auto px-2 md:px-10">
        <div class="py-6">
          <div class="w-full h-full">
            <router-view> </router-view>
          </div>
        </div>
      </div>
    </div>
  </div>
  <Toast />
</template>

<script>
import Sidebar from "../components/admin/Sidebar.vue";
import Toast from "../components/admin/Toast.vue";
export default {
  components: { Sidebar, Toast },
  data() {
    return {
      isScrolling: false,
      scrollTimeout: null,
    };
  },
  computed: {
    user() {
      return this.$store.state.user.user;
    },
  },
  methods: {
    onScroll() {
      this.isScrolling = true;
      clearTimeout(this.scrollTimeout);
      this.scrollTimeout = setTimeout(() => {
        this.isScrolling = false;
      }, 1000);
    },
  },
  beforeUnmount() {
    clearTimeout(this.scrollTimeout);
  },
  async created() {
    await this.$store.dispatch("settings/getSettings");
    await this.$store.dispatch("user/getUser");
    if (!localStorage.token) {
      this.$router.push("/login");
      return;
    }
    if (!(this.isAdmin || this.isUnitLeader)) {
      this.$router.push("/login");
      this.notifyUser(
        "Deine Rollen erlauben dir den Zugriff nicht. Wende dich an die Abteilungsleitung.",
        true,
      );
    }
  },
};
</script>

<style scoped>
.dashboard-scroll::-webkit-scrollbar {
  width: 8px;
}
.dashboard-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.dashboard-scroll::-webkit-scrollbar-thumb {
  background-color: transparent;
  border-radius: 9999px;
}
.dashboard-scroll.is-scrolling::-webkit-scrollbar-thumb,
.dashboard-scroll::-webkit-scrollbar-thumb:hover {
  background-color: rgba(55, 65, 81, 0.5);
}
@supports not selector(::-webkit-scrollbar) {
  .dashboard-scroll {
    scrollbar-width: thin;
    scrollbar-color: transparent transparent;
  }
  .dashboard-scroll.is-scrolling {
    scrollbar-color: rgba(55, 65, 81, 0.5) transparent;
  }
}
</style>
