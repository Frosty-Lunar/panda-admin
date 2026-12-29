<script setup lang="ts">
defineOptions({
  name: 'PandaLoader',
});
</script>

<template>
  <svg aria-hidden="true" class="panda-loader size-16" viewBox="0 0 64 64">
    <circle class="panda-loader__track" cx="32" cy="32" r="29" />
    <circle class="panda-loader__ring" cx="32" cy="32" r="29" />
    <g class="panda-loader__body">
      <ellipse cx="17.5" cy="20" rx="8" ry="7.5" fill="currentColor" />
      <ellipse cx="46.5" cy="20" rx="8" ry="7.5" fill="currentColor" />
      <ellipse class="panda-loader__face" cx="32" cy="36" rx="20" ry="17.5" />
      <ellipse
        class="panda-loader__patch"
        cx="24.5"
        cy="35"
        rx="5"
        ry="6.3"
        fill="currentColor"
        transform="rotate(26 24.5 35)"
      />
      <ellipse
        class="panda-loader__patch"
        cx="39.5"
        cy="35"
        rx="5"
        ry="6.3"
        fill="currentColor"
        transform="rotate(-26 39.5 35)"
      />
      <circle class="panda-loader__eye" cx="25.5" cy="36.5" r="1.55" />
      <circle class="panda-loader__eye" cx="38.5" cy="36.5" r="1.55" />
      <path
        d="M28.5 42.5c1.4-1.6 5.6-1.6 7 0-1 2.4-2.3 3.5-3.5 3.5s-2.5-1.1-3.5-3.5Z"
        fill="currentColor"
      />
    </g>
  </svg>
</template>

<style scoped>
.panda-loader {
  display: block;
  overflow: visible;
  color: currentcolor;
}

.panda-loader__track {
  opacity: 0.16;
  fill: none;
  stroke: hsl(var(--primary));
  stroke-width: 1.6;
}

.panda-loader__ring {
  fill: none;
  stroke: hsl(var(--primary));
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 72 28;
  transform-origin: center;
  animation: panda-loader-ring 1.3s linear infinite;
}

.panda-loader__body {
  transform-origin: center 36px;
  animation: panda-loader-breathe 2.6s ease-in-out infinite;
}

.panda-loader__face {
  fill: transparent;
  stroke: currentcolor;
  stroke-width: 1.6;
}

.panda-loader__eye {
  fill: hsl(var(--background));
}

.panda-loader__patch {
  animation: panda-loader-blink 5.2s ease-in-out infinite;
}

@keyframes panda-loader-ring {
  to {
    transform: rotate(360deg);
  }
}

@keyframes panda-loader-breathe {
  0%,
  100% {
    transform: scale(1);
  }

  50% {
    transform: scale(1.025);
  }
}

@keyframes panda-loader-blink {
  0%,
  88%,
  100% {
    scale: 1;
  }

  91%,
  94% {
    scale: 1 0.12;
  }
}

@media (prefers-reduced-motion: reduce) {
  .panda-loader__body,
  .panda-loader__patch,
  .panda-loader__ring {
    animation: none;
  }

  .panda-loader__ring {
    stroke-dasharray: 50 50;
    transform: rotate(135deg);
  }
}

@media (forced-colors: active) {
  .panda-loader__track {
    opacity: 1;
    stroke: CanvasText;
  }

  .panda-loader__ring {
    stroke: Highlight;
  }
}

@media (forced-colors: active) {
  .panda-loader__eye {
    fill: Canvas;
  }
}
</style>
