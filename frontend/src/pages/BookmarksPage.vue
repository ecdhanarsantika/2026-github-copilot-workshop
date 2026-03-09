<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <div>
          <h2>Bookmarks</h2>
          <p class="muted">Saved PR, PO, and GR items for quick access</p>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel" v-if="!loading">
      <p v-if="bookmarks.length === 0" class="muted">No bookmarks yet. Open any PR or PO detail page and click Bookmark to save it here.</p>
      <table v-else>
        <thead>
          <tr>
            <th>Type</th>
            <th>Number</th>
            <th>Status</th>
            <th>Saved On</th>
            <th style="width: 100px">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="bm in bookmarks" :key="bm.id">
            <td>
              <span class="type-badge" :class="bm.entityType.toLowerCase()">{{ bm.entityType }}</span>
            </td>
            <td>{{ bm.entityNumber || bm.entityId }}</td>
            <td>
              <span v-if="bm.entityStatus" class="status-badge" :class="bm.entityStatus.toLowerCase()">
                {{ bm.entityStatus }}
              </span>
              <span v-else class="muted">-</span>
            </td>
            <td>{{ formatDate(bm.createdAt) }}</td>
            <td>
              <RouterLink :to="detailPath(bm)" class="link">View</RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api';

const bookmarks = ref([]);
const loading = ref(true);
const errorMessage = ref('');

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('en-GB');
}

function detailPath(bm) {
  if (bm.entityType === 'PR') return `/requisitions/${bm.entityId}`;
  if (bm.entityType === 'PO') return `/purchase-orders/${bm.entityId}`;
  if (bm.entityType === 'GR') return `/goods-receipts/${bm.entityId}`;
  return '/';
}

async function load() {
  errorMessage.value = '';
  loading.value = true;
  try {
    const { items } = await api.listBookmarks();
    bookmarks.value = items;
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.type-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.type-badge.pr {
  background: #e3f2fd;
  color: #1565c0;
}

.type-badge.po {
  background: #e8f5e9;
  color: #2e7d32;
}

.type-badge.gr {
  background: #fff3e0;
  color: #e65100;
}

.link {
  font-weight: 600;
  color: var(--primary);
}
</style>
