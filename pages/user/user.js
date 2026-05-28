const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_tNRwAyr-mVd8X2JIGqIV6A__TAX4MMo'

Page({
  data: {
    openid: '',
    name: '',
    items: []
  },

  onLoad(options) {
    const openid = options && options.openid ? String(options.openid) : ''
    const name = options && options.name ? decodeURIComponent(String(options.name)) : ''

    this.setData({ openid, name })
    if (openid) this.load(openid)
  },

  load(openid) {
    wx.showLoading({ title: '加载中...' })
    wx.request({
      url: `${SUPABASE_URL}/rest/v1/images?select=*&openid=eq.${encodeURIComponent(openid)}&order=id.desc`,
      method: 'GET',
      header: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      },
      success: (res) => {
        wx.hideLoading()
        this.setData({ items: Array.isArray(res.data) ? res.data : [] })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '加载失败', icon: 'none' })
      }
    })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url
    const urls = (this.data.items || []).map(item => item.image).filter(Boolean)
    wx.previewImage({ current, urls })
  }
})
