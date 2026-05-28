const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlYmhpaXdhcHFrZnliYW1lbXZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1NTQ5OTksImV4cCI6MjA5NDEzMDk5OX0.9mlskQf63D1wyb5008HhKZI9JEysnIjxSovjMh1a-UM'

const STORAGE_USER_PROFILE = 'userProfile'
const STORAGE_SESSION_TOKEN = 'sessionToken'
const STORAGE_LOCAL_PROFILE = 'localProfile'

function expToLevel(exp) {
  const e = Number(exp || 0)
  if (Number.isNaN(e) || e < 0) return 1
  return Math.min(20, 1 + Math.floor(e / 20))
}

Page({
  data: {
    userProfile: null,
    hasSession: false,
    items: [],
    exp: 0,
    level: 1
  },

  onShow() {
    const userProfile = wx.getStorageSync(STORAGE_USER_PROFILE) || null
    const localProfile = wx.getStorageSync(STORAGE_LOCAL_PROFILE) || null
    const sessionToken = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''
    this.setData({
      userProfile: localProfile || userProfile,
      hasSession: !!sessionToken
    })
    if (sessionToken) {
      this.refresh()
      this.loadMe()
    }
  },

  goHome() {
    wx.navigateBack()
  },

  logout() {
    wx.removeStorageSync(STORAGE_SESSION_TOKEN)
    wx.removeStorageSync(STORAGE_USER_PROFILE)
    wx.removeStorageSync(STORAGE_LOCAL_PROFILE)
    this.setData({
      userProfile: null,
      hasSession: false,
      items: []
    })
  },

  refresh() {
    const sessionToken = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''
    if (!sessionToken) return

    wx.showLoading({ title: '加载中...' })
    wx.request({
      url: `${SUPABASE_URL}/functions/v1/wx-my-images`,
      method: 'POST',
      header: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      data: {
        session_token: sessionToken
      },
      success: (r) => {
        wx.hideLoading()
        const ok = r && r.data && r.data.ok
        if (!ok) {
          wx.showToast({ title: '加载失败', icon: 'none' })
          return
        }
        this.setData({ items: r.data.items || [] })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '加载失败', icon: 'none' })
      }
    })
  },

  async loadMe() {
    const sessionToken = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''
    if (!sessionToken) return

    wx.request({
      url: `${SUPABASE_URL}/functions/v1/wx-me`,
      method: 'POST',
      timeout: 30000,
      header: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      data: {
        session_token: sessionToken
      },
      success: (r) => {
        const ok = r && r.data && r.data.ok
        if (!ok) return
        const u = r.data.user || {}
        const exp = Number(u.exp || 0) || 0
        this.setData({
          exp,
          level: expToLevel(exp)
        })
      }
    })
  },

  deleteImage(e) {
    const id = Number(e.currentTarget.dataset.id || 0)
    if (!id) return

    const sessionToken = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''
    if (!sessionToken) return

    wx.showModal({
      title: '删除图片',
      content: '确认删除这张图片记录？',
      success: (m) => {
        if (!m.confirm) return

        wx.showLoading({ title: '删除中...' })
        wx.request({
          url: `${SUPABASE_URL}/functions/v1/wx-image-delete`,
          method: 'POST',
          timeout: 30000,
          header: {
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
          },
          data: {
            session_token: sessionToken,
            image_id: id
          },
          success: (r) => {
            wx.hideLoading()
            if (r.statusCode === 200 && r.data && r.data.ok) {
              this.refresh()
            } else {
              wx.showToast({ title: '无权限或已删除', icon: 'none' })
            }
          },
          fail: () => {
            wx.hideLoading()
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        })
      }
    })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url
    const urls = (this.data.items || []).map(i => i.image).filter(Boolean)
    wx.previewImage({ current, urls })
  }
})
