const COS = require('cos-wx-sdk-v5')

const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
// Supabase Dashboard -> Project Settings -> API -> anon public key
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlYmhpaXdhcHFrZnliYW1lbXZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1NTQ5OTksImV4cCI6MjA5NDEzMDk5OX0.9mlskQf63D1wyb5008HhKZI9JEysnIjxSovjMh1a-UM'

const COS_BUCKET = 'ant-data-1431750322'
const COS_REGION = 'ap-guangzhou'
const COS_PREFIX = 'ant-images/'

const STORAGE_USER_PROFILE = 'userProfile'
const STORAGE_SESSION_TOKEN = 'sessionToken'
const STORAGE_LOCAL_PROFILE = 'localProfile'

function sanitizeForKey(input) {
  const value = String(input || '').trim()
  if (!value) return 'anonymous'
  return value.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '_').slice(0, 32)
}

async function fetchCosTempKey() {
  // Requires cloud function "getCosTempKey" to be deployed with env vars set.
  const res = await wx.cloud.callFunction({ name: 'getCosTempKey', data: {} })
  const data = res && res.result ? res.result : null
  if (!data || !data.credentials) {
    throw new Error('getCosTempKey returned empty credentials')
  }
  return data
}

Page({
  data: {
    name: '',
    imagePaths: [],
    userProfile: null,
    hasSession: false,
    nickName: '',
    avatarUrl: '',
  },

  onLoad() {
    this._cos = null
    this._cosExpireAt = 0
    this.syncAuthState()
  },

  onShow() {
    this.syncAuthState()
  },

  syncAuthState() {
    const cached = wx.getStorageSync(STORAGE_USER_PROFILE) || null
    const localProfile = wx.getStorageSync(STORAGE_LOCAL_PROFILE) || null
    const token = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''

    this.setData({
      userProfile: cached,
      hasSession: !!token,
      nickName: (localProfile && localProfile.nickName) || (cached && cached.nickName) || '',
      avatarUrl: (localProfile && localProfile.avatarUrl) || (cached && cached.avatarUrl) || '',
      name: (this.data.name || '').trim() || (localProfile && localProfile.nickName) || (cached && cached.nickName) || '',
    })
  },

  clearLogin() {
    wx.removeStorageSync(STORAGE_SESSION_TOKEN)
    wx.removeStorageSync(STORAGE_LOCAL_PROFILE)
    wx.removeStorageSync(STORAGE_USER_PROFILE)
    this.setData({
      userProfile: null,
      hasSession: false,
      nickName: '',
      avatarUrl: '',
      name: '',
    })
  },

  onChooseAvatar(e) {
    const avatarUrl = e && e.detail && e.detail.avatarUrl ? String(e.detail.avatarUrl) : ''
    if (!avatarUrl) return
    const localProfile = wx.getStorageSync(STORAGE_LOCAL_PROFILE) || {}
    const next = { ...localProfile, avatarUrl }
    wx.setStorageSync(STORAGE_LOCAL_PROFILE, next)
    this.setData({ avatarUrl })
  },

  onNickInput(e) {
    const value = e && e.detail && typeof e.detail.value === 'string' ? e.detail.value : ''
    const nickName = String(value || '').trim()
    const localProfile = wx.getStorageSync(STORAGE_LOCAL_PROFILE) || {}
    const next = { ...localProfile, nickName }
    wx.setStorageSync(STORAGE_LOCAL_PROFILE, next)
    this.setData({
      nickName,
      name: (this.data.name || '').trim() || nickName,
    })
  },

  login() {
    if (this.data.hasSession) {
      wx.showModal({
        title: '已登录',
        content: '当前已有登录态，是否清除？',
        success: (m) => {
          if (!m.confirm) return
          this.clearLogin()
        },
      })
      return
    }

    wx.login({
      success: (loginRes) => {
        const code = loginRes && loginRes.code
        if (!code) return

        const localProfile = wx.getStorageSync(STORAGE_LOCAL_PROFILE) || {}
        const profile = {
          nickName: (this.data.nickName || localProfile.nickName || '').trim(),
          avatarUrl: this.data.avatarUrl || localProfile.avatarUrl || '',
        }

        wx.request({
          url: `${SUPABASE_URL}/functions/v1/wx-login`,
          method: 'POST',
          timeout: 30000,
          header: {
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          data: { code, profile },
          success: (r) => {
            if (r.statusCode !== 200) {
              console.error('wx-login failed', r.statusCode, r.data)
              wx.showToast({ title: '登录失败', icon: 'none' })
              return
            }

            const token = r && r.data && r.data.session_token
            if (token) {
              wx.setStorageSync(STORAGE_SESSION_TOKEN, token)
              this.setData({ hasSession: true })
            }
          },
          fail: (err) => {
            console.error('wx-login request failed', err)
            wx.showToast({ title: '登录失败', icon: 'none' })
          },
        })
      },
      fail: (err) => {
        console.error('wx.login failed', err)
        wx.showToast({ title: '登录失败', icon: 'none' })
      },
    })
  },

  chooseImage() {
    wx.chooseMedia({
      count: 9,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const paths = (res.tempFiles || []).map((item) => item.tempFilePath)
        this.setData({
          imagePaths: this.data.imagePaths.concat(paths),
        })
      },
    })
  },

  removeImage(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    if (Number.isNaN(idx)) return
    const next = this.data.imagePaths.slice()
    next.splice(idx, 1)
    this.setData({ imagePaths: next })
  },

  async getCosClient() {
    const now = Date.now()
    if (this._cos && this._cosExpireAt - now > 60 * 1000) return this._cos

    const temp = await fetchCosTempKey()
    const cred = temp.credentials
    const expireAt = Number(temp.expiredTime) * 1000

    this._cos = new COS({
      SecretId: cred.tmpSecretId,
      SecretKey: cred.tmpSecretKey,
      SecurityToken: cred.sessionToken,
    })
    this._cosExpireAt = expireAt || now + 10 * 60 * 1000
    return this._cos
  },

  async uploadToCos(imagePath, index, name) {
    const cos = await this.getCosClient()
    const safeName = sanitizeForKey(name)
    const fileName = `${COS_PREFIX}${Date.now()}-${index}-${safeName}.jpg`

    return new Promise((resolve, reject) => {
      cos.postObject(
        {
          Bucket: COS_BUCKET,
          Region: COS_REGION,
          Key: fileName,
          FilePath: imagePath,
        },
        (err, data) => {
          if (err) return reject(err)
          resolve(`https://${data.Location}`)
        },
      )
    })
  },

  createImageRecord(sessionToken, imageUrl, name, time) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: `${SUPABASE_URL}/functions/v1/wx-image-create`,
        method: 'POST',
        header: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        data: {
          session_token: sessionToken,
          image_url: imageUrl,
          name,
          time,
        },
        success: (r) => {
          if (r.statusCode === 200 && r.data && r.data.ok) resolve(r)
          else reject(r)
        },
        fail: reject,
      })
    })
  },

  async submit() {
    const name = (this.data.name || '').trim() || this.data.nickName || ''
    const imagePaths = this.data.imagePaths || []
    const sessionToken = wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''

    if (!name) {
      wx.showToast({ title: '请填写名字', icon: 'none' })
      return
    }
    if (!sessionToken) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    if (!imagePaths.length) {
      wx.showToast({ title: '请选择图片', icon: 'none' })
      return
    }

    wx.showLoading({ title: '上传中...' })

    try {
      for (let i = 0; i < imagePaths.length; i++) {
        const imageUrl = await this.uploadToCos(imagePaths[i], i, name)
        const time = new Date().toLocaleString()
        await this.createImageRecord(sessionToken, imageUrl, name, time)
      }

      wx.hideLoading()
      wx.showModal({
        title: '提交成功',
        content: `${name}，你的图片已提交。`,
        showCancel: false,
      })
      this.setData({ imagePaths: [] })
    } catch (err) {
      wx.hideLoading()
      console.error('submit failed', err)
      wx.showToast({ title: '提交失败', icon: 'none' })
    }
  },

  goList() {
    wx.navigateTo({ url: '/pages/list/list' })
  },

  goMe() {
    wx.navigateTo({ url: '/pages/me/me' })
  },
})

