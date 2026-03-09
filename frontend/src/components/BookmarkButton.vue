<template>
  <button
    class="bookmark-btn"
    :class="{ bookmarked: isBookmarked }"
    :title="isBookmarked ? 'Remove bookmark' : 'Add bookmark'"
    :disabled="loading"
    @click="handleToggle"
  >
    <svg
      class="bookmark-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        v-if="isBookmarked"
        d="M5 3h14a1 1 0 0 1 1 1v17.5l-8-3.5-8 3.5V4a1 1 0 0 1 1-1z"
        fill="currentColor"
      />
      <path
        v-else
        d="M5 3h14a1 1 0 0 1 1 1v17.5l-8-3.5-8 3.5V4a1 1 0 0 1 1-1z"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
      />
    </svg>
    <span>{{ isBookmarked ? 'Bookmarked' : 'Bookmark' }}</span>
  </button>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { api } from '../api';

const props = defineProps({
  entityType: { type: String, required: true },
  entityId: { type: String, required: true },
});

const isBookmarked = ref(false);
const loading = ref(false);

onMounted(async () => {
  if (!props.entityId) return;
  try {
    const result = await api.getBookmarkStatus(props.entityType, props.entityId);
    isBookmarked.value = result.bookmarked;
  } catch {
    // non-fatal: bookmark status unavailable
  }
});

async function handleToggle() {
  loading.value = true;
  try {
    const result = await api.toggleBookmark(props.entityType, props.entityId);
    isBookmarked.value = result.bookmarked;
  } catch {
    // non-fatal
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.bookmark-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: var(--radius-btn);
  border: 2px solid var(--primary);
  background: var(--white);
  color: var(--primary);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.bookmark-btn:hover:not(:disabled) {
  background: rgba(255, 64, 129, 0.08);
}

.bookmark-btn.bookmarked {
  background: var(--primary);
  color: var(--white);
}

.bookmark-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.bookmark-icon {
  flex-shrink: 0;
}
</style>
