export const state = () => ({
  /**
   * Changes each time $serverPlugins loads the plugins of the server.
   * Computed properties that read $serverPlugins read it too, so they update.
   */
  version: 0
})

export const mutations = {
  setLoaded(state) {
    state.version++
  }
}
