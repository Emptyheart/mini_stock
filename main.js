import Vue from 'vue'
import App from './App.vue'

App.mpType = 'app'

const app = new Vue({
  ...App
})
app.$mount()
