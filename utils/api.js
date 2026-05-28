const SUPABASE_URL = 'https://tebhiiwapqkfybamemvs.supabase.co'
const SUPABASE_ANON_KEY = ''

const STORAGE_SESSION_TOKEN = 'sessionToken'

function callFn(name, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${SUPABASE_URL}/functions/v1/${name}`,
      method: 'POST',
      timeout: 30000,
      header: {
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      data,
      success: (r) => {
        if (r.statusCode === 200) resolve(r.data)
        else reject(r)
      },
      fail: reject
    })
  })
}

function getSessionToken() {
  return wx.getStorageSync(STORAGE_SESSION_TOKEN) || ''
}

module.exports = {
  callFn,
  getSessionToken
}

