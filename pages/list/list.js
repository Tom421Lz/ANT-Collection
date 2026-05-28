const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_tNRwAyr-mVd8X2JIGqIV6A__TAX4MMo'

function groupByOpenid(items) {
  const map = new Map()

  for (const it of (items || [])) {
    const openid = (it && it.openid) ? String(it.openid) : ''
    if (!openid) continue
    const key = openid
    if (!map.has(key)) {
      map.set(key, {
        openid,
        name: it && it.name ? String(it.name) : '',
        coverUrl: it && it.image ? String(it.image) : '',
        count: 0
      })
    }
    const folder = map.get(key)
    folder.count += 1
    if (!folder.coverUrl && it && it.image) folder.coverUrl = String(it.image)
    // 用最新出现的非空 name 作为该用户展示名
    if (it && it.name) folder.name = String(it.name)
  }

  return Array.from(map.values())
    .sort((a, b) => (b.count - a.count))
}

Page({
  data: {
    folders: []
  },

  onShow() {
    this.load()
  },

  load() {
    wx.showLoading({ title: '加载中...' })
    wx.request({
      url: `${SUPABASE_URL}/rest/v1/images?select=*&order=id.desc`,
      method: 'GET',
      header: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      },
      success: (res) => {
        wx.hideLoading()
        const list = Array.isArray(res.data) ? res.data : []
        const folders = groupByOpenid(list)
        this.setData({ folders })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '加载失败', icon: 'none' })
      }
    })
  },

  openFolder(e) {
    const openid = e.currentTarget.dataset.openid ? String(e.currentTarget.dataset.openid) : ''
    const name = e.currentTarget.dataset.name ? String(e.currentTarget.dataset.name) : ''
    if (!openid) {
      return
    }
    wx.navigateTo({
      url: `/pages/user/user?openid=${encodeURIComponent(openid)}&name=${encodeURIComponent(name)}`
    })
  }
})
