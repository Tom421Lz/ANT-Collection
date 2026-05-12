const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
const SUPABASE_KEY = 'sb_publishable_tNRwAyr-mVd8X2JIGqIV6A__TAX4MMo'

Page({
  data: {
    imageList: []
  },

  onShow() {
    wx.request({
      url: `${SUPABASE_URL}/rest/v1/images?select=*&order=id.desc`,
      method: 'GET',

      header: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      },

      success: (res) => {
        console.log('图片墙数据', res.data)

        this.setData({
          imageList: res.data
        })
      },

      fail: (err) => {
        console.error('读取图片墙失败', err)

        wx.showToast({
          title: '读取失败',
          icon: 'none'
        })
      }
    })
  },

  previewImage(e) {
    const current = e.currentTarget.dataset.url
    const urls = this.data.imageList.map(item => item.image)

    wx.previewImage({
      current,
      urls
    })
  }
})