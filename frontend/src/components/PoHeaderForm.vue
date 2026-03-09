<template>
  <div class="card-panel">
    <p class="form-section-title">PO Header</p>
    <div class="form-row">
      <div class="form-group">
        <label>Vendor</label>
        <input
          :value="modelValue.vendorName"
          @input="emit('update:modelValue', { ...modelValue, vendorName: $event.target.value })"
          placeholder="Type..."
          required
        />
      </div>
      <div class="form-group">
        <label>Needed By date</label>
        <input
          type="date"
          :value="modelValue.neededByDate"
          @input="emit('update:modelValue', { ...modelValue, neededByDate: $event.target.value })"
        />
      </div>
      <div class="form-group">
        <label>Currency</label>
        <select
          :value="modelValue.currency"
          @change="emit('update:modelValue', { ...modelValue, currency: $event.target.value })"
        >
          <option value="">Select</option>
          <option value="IDR">IDR</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </select>
      </div>
      <div class="form-group">
        <label>Payment Terms</label>
        <input
          :value="modelValue.paymentTerms"
          @input="emit('update:modelValue', { ...modelValue, paymentTerms: $event.target.value })"
          placeholder="Type..."
        />
      </div>
    </div>
    <div class="form-row">
      <div class="form-group full">
        <label>Notes</label>
        <textarea
          :value="modelValue.notes"
          @input="emit('update:modelValue', { ...modelValue, notes: $event.target.value })"
          placeholder="Type..."
        />
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['update:modelValue']);
</script>
