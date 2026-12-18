import Vue from 'vue'
import { createPluginAppClient } from '@/utils/pluginAppClient'

/**
 * Plugins on the server (ALLOW_PLUGINS=1): actions and panels they add for the user.
 * $serverPlugins loads them when the socket is authenticated, when the server sends "plugins_updated"
 * and when the language changes. Components read them through the serverPlugins store module,
 * whose "version" changes on every load.
 */
export default function ({ store, $nativeHttp, $socket, $eventBus }, inject) {
  const client = createPluginAppClient({
    request: (method, path, body) => $nativeHttp.request(method, path, body),
    supported: {
      extensionTargets: ['item.detail.actions', 'episode.actions', 'item.detail.panel'],
      pageBlockTypes: [],
      formFieldTypes: ['text', 'textarea', 'password', 'number', 'checkbox', 'select', 'section']
    }
  })

  let loading = null
  const load = async () => {
    if (!store.state.user.serverConnectionConfig) return
    if (loading) return loading
    loading = client
      .load(Vue.prototype.$languageCodes?.current || null)
      .catch((error) => console.error('[serverPlugins] Failed to load plugins', error))
      .finally(() => {
        loading = null
        store.commit('serverPlugins/setLoaded')
      })
    return loading
  }

  $socket.on('initialized', load)
  $socket.on('plugins_updated', load)
  if ($eventBus) $eventBus.$on('change-lang', load)

  inject('serverPlugins', {
    client,
    load,
    /**
     * @param {string} target e.g. "item.detail.actions"
     * @returns {import('@/utils/pluginAppClient').AppExtension[]} nothing while not connected to a server
     */
    getExtensions(target) {
      // Read so that computed properties update when the plugins are loaded again
      // eslint-disable-next-line no-unused-expressions
      store.state.serverPlugins.version
      if (!store.state.user.serverConnectionConfig) return []
      return client.getExtensions(target)
    }
  })
}
