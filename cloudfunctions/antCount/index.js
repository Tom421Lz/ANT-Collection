const cloud = require('wx-server-sdk')

cloud.init()

// 预留：这里后续接你的模型推理接口
// 入参：{ imageUrl, name }
exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const imageUrl = (event && event.imageUrl) || ''
  const name = (event && event.name) || ''

  // TODO: 调用你自己的模型服务，返回 { count, boxes, ... }
  return {
    ok: true,
    todo: true,
    imageUrl,
    name,
    openid: wxContext.OPENID,
    count: null
  }
}
