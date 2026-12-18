<template>
  <div v-if="panels.length" class="w-full">
    <div v-for="item in panels" :key="`${item.extension.pluginId}/${item.extension.name}`" class="w-full py-2" data-plugin-panel>
      <p class="text-base font-semibold">{{ item.panel.title || item.extension.label }}</p>
      <p v-if="item.panel.text" class="text-sm whitespace-pre-line pt-1">{{ item.panel.text }}</p>
      <div v-for="(row, index) in item.panel.rows" :key="`row-${index}`" class="flex text-sm py-0.5">
        <p class="text-fg-muted w-32 flex-shrink-0 pr-2">{{ row.label }}</p>
        <!-- Long values show 4 lines until tapped -->
        <p class="break-words min-w-0 whitespace-pre-line" :class="{ 'line-clamp-4': !isExpanded(item, index) }" data-plugin-panel-value @click="toggleExpanded(item, index)">{{ row.value }}</p>
      </div>
      <div v-if="item.panel.links.length" class="flex flex-wrap pt-1">
        <a v-for="(link, index) in item.panel.links" :key="`link-${index}`" :href="link.url" class="text-sm text-blue-400 underline mr-4 py-0.5" @click.prevent="openLink(link.url)">{{ link.label }}</a>
      </div>
    </div>
  </div>
</template>

<script>
import { Browser } from '@capacitor/browser'

/**
 * Panels that plugins on the server show on the item page ("item.detail.panel")
 */
export default {
  props: {
    /** Library item id on the server, null for items that are not on the connected server */
    libraryItemId: String
  },
  data() {
    return {
      /** @type {{ extension: Object, panel: Object }[]} */
      panels: [],
      loadId: 0,
      /** Rows whose whole value is shown, as "pluginId/extension/row" */
      expandedRows: []
    }
  },
  computed: {
    panelExtensions() {
      if (!this.libraryItemId) return []
      return this.$serverPlugins.getExtensions('item.detail.panel')
    }
  },
  watch: {
    panelExtensions: {
      handler() {
        this.loadPanels()
      },
      immediate: true
    }
  },
  methods: {
    async loadPanels() {
      const loadId = ++this.loadId
      const libraryItemId = this.libraryItemId
      const results = await Promise.all(
        this.panelExtensions.map(async (extension) => {
          try {
            const panel = await this.$serverPlugins.client.loadPanel(extension, libraryItemId)
            return panel ? { extension, panel } : null
          } catch (error) {
            // A panel that fails is left out, the rest of the page works
            console.error(`[PluginPanels] Failed to load panel "${extension.name}" of plugin "${extension.pluginName}"`, error)
            return null
          }
        })
      )
      // Only the latest load counts, e.g. after the plugins changed while loading
      if (loadId === this.loadId) this.panels = results.filter(Boolean)
    },
    rowKey(item, index) {
      return `${item.extension.pluginId}/${item.extension.name}/${index}`
    },
    isExpanded(item, index) {
      return this.expandedRows.includes(this.rowKey(item, index))
    },
    toggleExpanded(item, index) {
      const key = this.rowKey(item, index)
      this.expandedRows = this.isExpanded(item, index) ? this.expandedRows.filter((k) => k !== key) : [...this.expandedRows, key]
    },
    openLink(url) {
      if (!/^https?:\/\//i.test(url)) return
      Browser.open({ url })
    }
  }
}
</script>
