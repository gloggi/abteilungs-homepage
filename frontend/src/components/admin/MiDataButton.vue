<template>
  <!-- MiData brand colors are the one allowed exception (DESIGN.md → Bridges). -->
  <button
    type="button"
    class="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#622648] px-6 text-sm font-medium text-white shadow-xs ring-offset-white transition-colors hover:bg-[#81516d] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-gray-950 focus-visible:ring-offset-2"
  >
    <img :src="getAsset('pbs.svg')" alt="" class="size-6" />
    {{ $t("dashboard.viaPbsMiData") }}
  </button>
</template>

<script>
export default {};
</script>

<style></style>
