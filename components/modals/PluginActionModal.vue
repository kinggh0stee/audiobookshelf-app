<template>
  <modals-modal v-model="show" :width="400" height="100%" :processing="processing">
    <template #outer>
      <div class="absolute top-11 left-4 z-40 pr-4">
        <p class="text-white text-2xl truncate">{{ extension ? extension.label : '' }}</p>
      </div>
    </template>
    <div class="w-full h-full overflow-hidden absolute top-0 left-0 flex items-center justify-center" @click="show = false">
      <div v-if="extension" class="w-full rounded-lg bg-primary border border-border overflow-y-auto overflow-x-hidden relative mt-16 p-4" style="max-height: 80vh" @click.stop>
        <p class="text-xs text-fg-muted mb-2">{{ extension.pluginName }}</p>
        <p v-if="message" class="text-base mb-4 whitespace-pre-line">{{ message }}</p>
        <form @submit.prevent="submit">
          <template v-for="field in shownFields">
            <p v-if="field.type === 'section'" :key="`section-${field.label}`" class="text-base font-semibold pt-2 pb-1">{{ field.label }}</p>
            <div v-else :key="field.name" class="py-2" :data-field="field.name">
              <ui-checkbox v-if="field.type === 'checkbox'" v-model="values[field.name]" :label="fieldLabel(field)" />
              <ui-textarea-with-label v-else-if="field.type === 'textarea'" v-model="values[field.name]" :label="fieldLabel(field)" :rows="3" :disabled="processing" />
              <ui-dropdown v-else-if="field.type === 'select' && !field.multiple" v-model="values[field.name]" :label="fieldLabel(field)" :items="optionItems(field)" :disabled="processing" />
              <div v-else-if="field.type === 'select'">
                <p class="text-sm font-semibold pb-1">{{ fieldLabel(field) }}</p>
                <ui-checkbox v-for="option in field.options" :key="String(option.value)" :value="values[field.name].includes(option.value)" :label="option.label" small class="py-1" @input="toggleOption(field, option.value, $event)" />
              </div>
              <ui-text-input-with-label v-else v-model="values[field.name]" :label="fieldLabel(field)" :type="field.type === 'number' ? 'number' : field.type === 'password' ? 'password' : 'text'" :placeholder="field.placeholder || ''" :disabled="processing" />
              <p v-if="field.description" class="text-xs text-fg-muted pt-1">{{ field.description }}</p>
            </div>
          </template>
          <div class="flex pt-4">
            <ui-btn type="button" :disabled="processing" @click="show = false">{{ $strings.ButtonCancel }}</ui-btn>
            <div class="flex-grow" />
            <ui-btn type="submit" color="success" :loading="processing">{{ $strings.ButtonSubmit }}</ui-btn>
          </div>
        </form>
      </div>
    </div>
  </modals-modal>
</template>

<script>
import { getFormDefaults, getShownFields, getValuesToSend } from '@/utils/pluginAppClient'

/**
 * The prompt of a plugin action: its message and form. Runs the action with the values on submit.
 * Only used for prompts the app can show (extension.canRunInApp).
 */
export default {
  props: {
    value: Boolean,
    /** @type {import('@/utils/pluginAppClient').AppExtension} */
    extension: Object,
    /** Library item id, or episode id for "episode.actions" */
    entityId: String
  },
  data() {
    return {
      values: {},
      processing: false
    }
  },
  watch: {
    value(isOpen) {
      if (isOpen) this.values = getFormDefaults(this.formFields)
    }
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    },
    message() {
      return this.extension?.prompt?.message || ''
    },
    formFields() {
      return this.extension?.prompt?.formFields || []
    },
    shownFields() {
      return getShownFields(this.formFields, this.values)
    }
  },
  methods: {
    fieldLabel(field) {
      return field.required ? `${field.label} *` : field.label
    },
    optionItems(field) {
      return (field.options || []).map((option) => ({ text: option.label, value: option.value }))
    },
    toggleOption(field, value, checked) {
      const current = this.values[field.name] || []
      this.values[field.name] = checked ? [...current.filter((v) => v !== value), value] : current.filter((v) => v !== value)
    },
    /** Number inputs give strings: the server wants numbers, or null when empty */
    valuesForServer() {
      const values = getValuesToSend(this.formFields, this.values)
      for (const field of this.formFields) {
        if (field.type !== 'number' || !(field.name in values)) continue
        const value = values[field.name]
        values[field.name] = value === '' || value === null || value === undefined ? null : Number(value)
      }
      return values
    },
    async submit() {
      if (this.processing) return
      this.processing = true
      try {
        const { message } = await this.$serverPlugins.client.runAction(this.extension, this.entityId, this.valuesForServer())
        this.$toast.success(message || this.$strings.ToastPluginActionSuccess)
        this.show = false
      } catch (error) {
        // The server says what is wrong, e.g. a required field
        this.$toast.error(error?.message || this.$strings.ToastPluginActionFailed)
      } finally {
        this.processing = false
      }
    }
  }
}
</script>
