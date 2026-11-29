<template>
  <ButtonComponent variant="ghost" size="icon-sm" :pressed="!!active">
    <slot></slot>
  </ButtonComponent>
</template>

<script>
import ButtonComponent from "../ButtonComponent.vue";

// Toolbar toggle button: ButtonComponent ghost / icon-sm with pressed state.
export default {
  components: { ButtonComponent },
  props: ["active"],
};
</script>
