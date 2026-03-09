import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import PoHeaderForm from '../../src/components/PoHeaderForm.vue';

describe('PoHeaderForm', () => {
  const defaultProps = {
    modelValue: {
      vendorName: '',
      neededByDate: '',
      currency: '',
      paymentTerms: '',
      notes: '',
    },
  };

  it('renders the PO Header title', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    expect(wrapper.text()).toContain('PO Header');
  });

  it('renders all field labels', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    const text = wrapper.text();
    expect(text).toContain('Vendor');
    expect(text).toContain('Needed By date');
    expect(text).toContain('Currency');
    expect(text).toContain('Payment Terms');
    expect(text).toContain('Notes');
  });

  it('displays the current vendorName value', () => {
    const wrapper = mount(PoHeaderForm, {
      props: { modelValue: { ...defaultProps.modelValue, vendorName: 'PT Maju Jaya' } },
    });
    expect(wrapper.find('input').element.value).toBe('PT Maju Jaya');
  });

  it('emits update:modelValue when typing in vendor field', async () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    await wrapper.find('input').setValue('New Vendor');
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeTruthy();
    expect(emitted[0][0]).toMatchObject({ vendorName: 'New Vendor' });
  });

  it('has the required attribute on the vendor input', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    expect(wrapper.find('input[required]').exists()).toBe(true);
  });

  it('renders a textarea for notes', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    expect(wrapper.find('textarea').exists()).toBe(true);
  });

  it('renders a select for currency', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    expect(wrapper.find('select').exists()).toBe(true);
  });

  it('currency select includes IDR, USD, and EUR options', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    const optionValues = wrapper.findAll('option').map((o) => o.element.value);
    expect(optionValues).toContain('IDR');
    expect(optionValues).toContain('USD');
    expect(optionValues).toContain('EUR');
  });

  it('emits update:modelValue with updated currency when select changes', async () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    await wrapper.find('select').setValue('USD');
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeTruthy();
    expect(emitted[0][0]).toMatchObject({ currency: 'USD' });
  });

  it('neededByDate input has type="date"', () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    expect(wrapper.find('input[type="date"]').exists()).toBe(true);
  });

  it('emits update:modelValue with updated paymentTerms when typed', async () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    // inputs: [0] vendor, [1] date, [2] paymentTerms
    const paymentTermsInput = wrapper.findAll('input')[2];
    await paymentTermsInput.setValue('Net 30');
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeTruthy();
    expect(emitted[0][0]).toMatchObject({ paymentTerms: 'Net 30' });
  });

  it('emits update:modelValue with updated notes when textarea changes', async () => {
    const wrapper = mount(PoHeaderForm, { props: defaultProps });
    await wrapper.find('textarea').setValue('Rush order');
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted).toBeTruthy();
    expect(emitted[0][0]).toMatchObject({ notes: 'Rush order' });
  });

  it('displays the current currency value in the select', () => {
    const wrapper = mount(PoHeaderForm, {
      props: { modelValue: { ...defaultProps.modelValue, currency: 'EUR' } },
    });
    expect(wrapper.find('select').element.value).toBe('EUR');
  });
});
