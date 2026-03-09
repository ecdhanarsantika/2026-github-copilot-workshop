<template>
  <section>
    <!-- Page header -->
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Create Purchase Order</h2>
          <p class="muted">Allocate approved PR lines to a new Purchase Order</p>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <form @submit.prevent="handleSubmit">
      <!-- PO Header -->
      <PoHeaderForm v-model="header" />

      <!-- Summary bar -->
      <PoSummary
        :selectedCount="selectedLines.length"
        :estimatedTotal="estimatedTotal"
      />

      <!-- PR Line allocation table -->
      <LineAllocationTable
        :lines="availableLines"
        v-model:selectedLines="selectedLines"
      />

      <!-- Action buttons -->
      <div class="btn-group">
        <RouterLink to="/purchase-orders" class="btn btn-outline">Cancel</RouterLink>
        <button class="btn btn-primary" type="submit">Save As Draft</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { api } from '../api';
import PoHeaderForm from '../components/PoHeaderForm.vue';
import PoSummary from '../components/PoSummary.vue';
import LineAllocationTable from '../components/LineAllocationTable.vue';

const router = useRouter();
const errorMessage = ref('');

const header = reactive({
  vendorName: '',
  neededByDate: '',
  currency: '',
  paymentTerms: '',
  notes: '',
});

const selectedLines = ref([]);
const availableLines = ref([]);

const estimatedTotal = computed(() => {
  return selectedLines.value.reduce((sum, s) => {
    return sum + s.allocQty * s.unitPrice;
  }, 0);
});

onMounted(async () => {
  try {
    const { items } = await api.listRequisitions();
    const approvedPrs = items.filter((pr) => pr.status === 'APPROVED');

    const lineGroups = await Promise.all(
      approvedPrs.map((pr) => api.getRequisitionOpenLines(pr.id)),
    );

    availableLines.value = lineGroups.flatMap(({ requisition, openLines }) =>
      openLines.map((line) => ({
        prLineId: line.id,
        prNumber: requisition.prNumber,
        lineNo: line.lineNo,
        itemCode: line.itemCode,
        itemName: line.itemName,
        uom: line.uom,
        siteCode: line.siteCode,
        qtyRequested: line.qtyRequested,
        qtyOpen: line.qtyOpenForPo,
        estUnitPrice: line.estUnitPrice,
      })),
    );
  } catch (error) {
    errorMessage.value = error.message;
  }
});

async function handleSubmit() {
  errorMessage.value = '';

  if (!header.vendorName.trim()) {
    errorMessage.value = 'Vendor name is required.';
    return;
  }
  if (selectedLines.value.length === 0) {
    errorMessage.value = 'Select at least one PR line to allocate.';
    return;
  }

  const payload = {
    vendorName: header.vendorName,
    neededByDate: header.neededByDate || null,
    currency: header.currency || null,
    paymentTerms: header.paymentTerms || null,
    notes: header.notes || null,
    lines: selectedLines.value.map((s) => {
      const src = availableLines.value.find((l) => l.prLineId === s.prLineId);
      return {
        prLineId: s.prLineId,
        qtyOrdered: s.allocQty,
        unitPrice: s.unitPrice,
        itemCode: src.itemCode,
        itemName: src.itemName,
        uom: src.uom,
        siteCode: src.siteCode,
      };
    }),
  };

  try {
    const po = await api.createPurchaseOrder(payload);
    router.push(`/purchase-orders/${po.id}`);
  } catch (error) {
    errorMessage.value = error.message;
  }
}
</script>
